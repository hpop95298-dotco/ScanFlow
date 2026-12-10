-- 002 — Identity core (docs/ARCHITECTURE_PLAN.md §5.3, §13.2–§13.5)
--
-- Runs as scanflow_owner in one transaction. Each table is created together with its
-- constraints, ENABLE + FORCE ROW LEVEL SECURITY, policies and grants, so no table is ever
-- reachable by scanflow_app without RLS.
--
-- Access model (scanflow_app; scanflow_owner is subject to FORCE RLS and has no policies):
--   * Context comes only from scanflow.app_current_user_id() / app_current_org_id() (001), which
--     the API sets with set_config(..., true) from the verified token and a verified ACTIVE
--     membership. Missing context => NULL => no rows (fail closed).
--   * users          — display profile only (id, full_name, locale): own row in any context, plus
--                      ACTIVE members of the active organization context. email,
--                      is_platform_admin, last_login_at, password_hash and lockout columns are
--                      not readable by scanflow_app at all; authentication reads them later only
--                      through narrowly scoped functions (migration 003).
--   * organizations  — non-sensitive metadata only (id, name, slug, industry_code, locale,
--                      currency, timezone, timestamps) of the active organization context and of
--                      organizations where the user has an ACTIVE membership (switcher). `plan`
--                      (billing) is not readable by scanflow_app at all.
--   * organization_settings — readable and writable ONLY by an active owner of the active
--                      organization context. Settings live in their own table because PostgreSQL
--                      column privileges apply to the whole role, not per row: a column of
--                      `organizations` could not be owner-only for one row and hidden for others.
--   * memberships    — own memberships in every organization (switching); all memberships of the
--                      active organization context. Nothing else.
--   * Writes         — users: own full_name/locale. organizations: metadata columns of the active
--                      organization, owners only. organization_settings: owners only.
--                      memberships: role/status/branch_scope and DELETE in the active
--                      organization, owners only.
--   * No INSERT or TRUNCATE for scanflow_app: users, organizations, settings and memberships are
--     created only by the dedicated functions of migrations 003/004.
--   * users.is_platform_admin grants no access to anything.
--
-- Not in this migration: tokens, invitations, activity_log, branches, SECURITY DEFINER functions.

-- 1. Shared helpers -----------------------------------------------------------------------------

-- Keeps updated_at current on every UPDATE.
CREATE FUNCTION scanflow.set_updated_at()
    RETURNS trigger
    LANGUAGE plpgsql
    SET search_path = pg_catalog
AS $$
BEGIN
    NEW.updated_at := pg_catalog.now();
    RETURN NEW;
END;
$$;

-- Rejects changes to the columns named in the trigger arguments (identity and tenant keys).
-- Fires for every UPDATE, whatever the role (RLS bypass does not skip triggers). A table owner or
-- superuser can still disable triggers explicitly (ALTER TABLE ... DISABLE TRIGGER); that is an
-- administrative action outside the application's privileges.
CREATE FUNCTION scanflow.enforce_immutable_columns()
    RETURNS trigger
    LANGUAGE plpgsql
    SET search_path = pg_catalog
AS $$
DECLARE
    v_column text;
    v_old jsonb := pg_catalog.to_jsonb(OLD);
    v_new jsonb := pg_catalog.to_jsonb(NEW);
BEGIN
    FOREACH v_column IN ARRAY TG_ARGV LOOP
        IF v_old -> v_column IS DISTINCT FROM v_new -> v_column THEN
            RAISE EXCEPTION '%.%: column "%" cannot be changed', TG_TABLE_SCHEMA, TG_TABLE_NAME, v_column
                USING ERRCODE = 'integrity_constraint_violation';
        END IF;
    END LOOP;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION scanflow.set_updated_at() FROM PUBLIC;
REVOKE ALL ON FUNCTION scanflow.enforce_immutable_columns() FROM PUBLIC;

-- 2. users ---------------------------------------------------------------------------------------

CREATE TABLE scanflow.users (
    id                 uuid        PRIMARY KEY,
    email              text        NOT NULL,
    password_hash      text        NOT NULL,
    full_name          text        NOT NULL,
    locale             text        NOT NULL DEFAULT 'en',
    is_platform_admin  boolean     NOT NULL DEFAULT false,
    last_login_at      timestamptz,
    -- Temporary lockout (§13.1 D11); maintained by the authentication functions of migration 003.
    failed_login_count integer     NOT NULL DEFAULT 0,
    locked_until       timestamptz,
    created_at         timestamptz NOT NULL DEFAULT pg_catalog.now(),
    updated_at         timestamptz NOT NULL DEFAULT pg_catalog.now(),
    CONSTRAINT users_id_uuid_v7 CHECK (
        pg_catalog.substr(id::text, 15, 1) = '7' AND pg_catalog.substr(id::text, 20, 1) IN ('8', '9', 'a', 'b')),
    CONSTRAINT users_email_format CHECK (
        pg_catalog.length(email) BETWEEN 3 AND 254
        AND email = pg_catalog.btrim(email)
        AND email ~ '^[^@\s]+@[^@\s]+$'),
    -- Only Argon2id hashes (§9); a plaintext or other hash format can never be stored.
    CONSTRAINT users_password_hash_argon2id CHECK (password_hash ~ '^\$argon2id\$v=19\$m=\d+,t=\d+,p=\d+\$[A-Za-z0-9+/]+\$[A-Za-z0-9+/]+$'),
    CONSTRAINT users_full_name_length CHECK (
        pg_catalog.length(pg_catalog.btrim(full_name)) BETWEEN 1 AND 200),
    CONSTRAINT users_locale_supported CHECK (locale IN ('ar', 'en')),
    CONSTRAINT users_failed_login_count_nonnegative CHECK (failed_login_count >= 0)
);

-- Case-insensitive global uniqueness; also the index for login lookups by email.
CREATE UNIQUE INDEX users_email_lower_key ON scanflow.users (pg_catalog.lower(email));

CREATE TRIGGER users_immutable_columns
    BEFORE UPDATE ON scanflow.users
    FOR EACH ROW EXECUTE FUNCTION scanflow.enforce_immutable_columns('id', 'created_at');
CREATE TRIGGER users_set_updated_at
    BEFORE UPDATE ON scanflow.users
    FOR EACH ROW EXECUTE FUNCTION scanflow.set_updated_at();

COMMENT ON TABLE scanflow.users IS
    'Platform-wide user accounts. scanflow_app may read only id, full_name and locale.';

-- 3. organizations -------------------------------------------------------------------------------

CREATE TABLE scanflow.organizations (
    id             uuid        PRIMARY KEY,
    name           text        NOT NULL,
    slug           text        NOT NULL,
    industry_code  text,                                   -- set during onboarding (Step 2)
    default_locale text        NOT NULL DEFAULT 'en',
    currency       text        NOT NULL DEFAULT 'USD',
    timezone       text        NOT NULL DEFAULT 'UTC',
    plan           text        NOT NULL DEFAULT 'free',   -- billing: not readable by scanflow_app
    created_at     timestamptz NOT NULL DEFAULT pg_catalog.now(),
    updated_at     timestamptz NOT NULL DEFAULT pg_catalog.now(),
    CONSTRAINT organizations_id_uuid_v7 CHECK (
        pg_catalog.substr(id::text, 15, 1) = '7' AND pg_catalog.substr(id::text, 20, 1) IN ('8', '9', 'a', 'b')),
    CONSTRAINT organizations_slug_key UNIQUE (slug),
    CONSTRAINT organizations_name_length CHECK (
        pg_catalog.length(pg_catalog.btrim(name)) BETWEEN 1 AND 200),
    CONSTRAINT organizations_slug_format CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$'),
    CONSTRAINT organizations_industry_code_format CHECK (industry_code ~ '^[a-z][a-z0-9_]{1,49}$'),
    CONSTRAINT organizations_default_locale_supported CHECK (default_locale IN ('ar', 'en')),
    CONSTRAINT organizations_currency_format CHECK (currency ~ '^[A-Z]{3}$'),
    CONSTRAINT organizations_timezone_format CHECK (timezone ~ '^[A-Za-z0-9_+/-]{1,64}$'),
    CONSTRAINT organizations_plan_format CHECK (plan ~ '^[a-z][a-z0-9_]{1,31}$')
);

-- Rejects time zone names PostgreSQL does not know (the CHECK above only limits the characters).
CREATE FUNCTION scanflow.organizations_validate_timezone()
    RETURNS trigger
    LANGUAGE plpgsql
    SET search_path = pg_catalog
AS $$
BEGIN
    PERFORM pg_catalog.now() AT TIME ZONE NEW.timezone;
    RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION scanflow.organizations_validate_timezone() FROM PUBLIC;

CREATE TRIGGER organizations_immutable_columns
    BEFORE UPDATE ON scanflow.organizations
    FOR EACH ROW EXECUTE FUNCTION scanflow.enforce_immutable_columns('id', 'created_at');
CREATE TRIGGER organizations_set_updated_at
    BEFORE UPDATE ON scanflow.organizations
    FOR EACH ROW EXECUTE FUNCTION scanflow.set_updated_at();
CREATE TRIGGER organizations_validate_timezone
    BEFORE INSERT OR UPDATE OF timezone ON scanflow.organizations
    FOR EACH ROW EXECUTE FUNCTION scanflow.organizations_validate_timezone();

COMMENT ON TABLE scanflow.organizations IS
    'Tenants. Created only by the registration function (migration 004).';

-- 3b. organization_settings ------------------------------------------------------------------------
--
-- One row per organization, owner-only (read and write) through its own RLS policies. Kept apart
-- from `organizations` so that members who may see an organization's name never gain a query path
-- to its settings.

CREATE TABLE scanflow.organization_settings (
    organization_id uuid        PRIMARY KEY,
    settings        jsonb       NOT NULL DEFAULT '{}'::jsonb,
    created_at      timestamptz NOT NULL DEFAULT pg_catalog.now(),
    updated_at      timestamptz NOT NULL DEFAULT pg_catalog.now(),
    CONSTRAINT organization_settings_organization_fkey FOREIGN KEY (organization_id)
        REFERENCES scanflow.organizations (id) ON DELETE RESTRICT,
    CONSTRAINT organization_settings_object CHECK (pg_catalog.jsonb_typeof(settings) = 'object')
);

CREATE TRIGGER organization_settings_immutable_columns
    BEFORE UPDATE ON scanflow.organization_settings
    FOR EACH ROW EXECUTE FUNCTION scanflow.enforce_immutable_columns('organization_id', 'created_at');
CREATE TRIGGER organization_settings_set_updated_at
    BEFORE UPDATE ON scanflow.organization_settings
    FOR EACH ROW EXECUTE FUNCTION scanflow.set_updated_at();

COMMENT ON TABLE scanflow.organization_settings IS
    'Organization settings; readable and writable only by an active owner of the active organization context.';

-- 4. memberships ---------------------------------------------------------------------------------

CREATE TABLE scanflow.memberships (
    id              uuid        PRIMARY KEY,
    organization_id uuid        NOT NULL,
    user_id         uuid        NOT NULL,
    role            text        NOT NULL,
    status          text        NOT NULL DEFAULT 'active',
    branch_scope    uuid[],                                -- NULL = all branches (enforced later)
    created_at      timestamptz NOT NULL DEFAULT pg_catalog.now(),
    updated_at      timestamptz NOT NULL DEFAULT pg_catalog.now(),
    CONSTRAINT memberships_id_uuid_v7 CHECK (
        pg_catalog.substr(id::text, 15, 1) = '7' AND pg_catalog.substr(id::text, 20, 1) IN ('8', '9', 'a', 'b')),
    CONSTRAINT memberships_organization_fkey FOREIGN KEY (organization_id)
        REFERENCES scanflow.organizations (id) ON DELETE RESTRICT,
    CONSTRAINT memberships_user_fkey FOREIGN KEY (user_id)
        REFERENCES scanflow.users (id) ON DELETE RESTRICT,
    -- One membership per user and organization; also the (organization_id, user_id) and
    -- organization_id lookup index.
    CONSTRAINT memberships_organization_user_key UNIQUE (organization_id, user_id),
    -- Target for composite foreign keys from future tenant tables: (organization_id, membership_id)
    -- REFERENCES memberships (organization_id, id) guarantees the membership is in the same tenant.
    CONSTRAINT memberships_organization_id_key UNIQUE (organization_id, id),
    CONSTRAINT memberships_role_valid CHECK (
        role IN ('owner', 'inventory_manager', 'warehouse_staff', 'auditor', 'viewer')),
    CONSTRAINT memberships_status_valid CHECK (status IN ('active', 'suspended')),
    CONSTRAINT memberships_branch_scope_valid CHECK (
        branch_scope IS NULL
        OR (pg_catalog.cardinality(branch_scope) >= 1
            AND pg_catalog.array_position(branch_scope, NULL) IS NULL))
);

-- Organizations of a user (switching) and the active-membership check of every request.
CREATE INDEX memberships_user_id_idx ON scanflow.memberships (user_id);
CREATE INDEX memberships_active_user_organization_idx
    ON scanflow.memberships (user_id, organization_id) WHERE status = 'active';
-- Active owners of an organization (last-owner invariant, owner checks).
CREATE INDEX memberships_active_owners_idx
    ON scanflow.memberships (organization_id) WHERE role = 'owner' AND status = 'active';

-- Every organization keeps at least one ACTIVE owner. Removing, suspending or demoting an active
-- owner first locks the organization row (serializes all owner changes of that organization),
-- then locks the remaining active owners with FOR UPDATE. Under READ COMMITTED the second
-- transaction re-reads the committed state after the first one finishes and is rejected; under
-- REPEATABLE READ / SERIALIZABLE the concurrent change raises a serialization failure. If the
-- caller cannot see and lock the organization row, the change is rejected (fail closed).
--
-- Scope of the guarantee:
--   * Covers every row-level UPDATE and DELETE on memberships, by any role and through any path:
--     scanflow_app (direct DML under RLS), future SECURITY DEFINER functions (BYPASSRLS does not
--     skip triggers), and ordinary DML by scanflow_owner or a superuser.
--   * Does NOT cover administrative actions that bypass row triggers: TRUNCATE, ALTER TABLE ...
--     DISABLE TRIGGER, or session_replication_role = replica. scanflow_app has no TRUNCATE
--     privilege and cannot alter the table or set that parameter; the table owner
--     (scanflow_owner, migrations only) and superusers can. A trigger cannot restrict them.
CREATE FUNCTION scanflow.memberships_keep_last_owner()
    RETURNS trigger
    LANGUAGE plpgsql
    SET search_path = pg_catalog
AS $$
DECLARE
    v_organization uuid;
    v_remaining integer;
BEGIN
    IF OLD.role <> 'owner' OR OLD.status <> 'active' THEN
        RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
    END IF;
    IF TG_OP = 'UPDATE' AND NEW.role = 'owner' AND NEW.status = 'active' THEN
        RETURN NEW;
    END IF;

    SELECT o.id INTO v_organization
    FROM scanflow.organizations o
    WHERE o.id = OLD.organization_id
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'cannot verify the owners of organization %', OLD.organization_id
            USING ERRCODE = 'insufficient_privilege';
    END IF;

    SELECT pg_catalog.count(*) INTO v_remaining
    FROM (
        SELECT m.id
        FROM scanflow.memberships m
        WHERE m.organization_id = OLD.organization_id
          AND m.role = 'owner'
          AND m.status = 'active'
          AND m.id <> OLD.id
        FOR UPDATE
    ) AS remaining_owners;

    IF v_remaining = 0 THEN
        RAISE EXCEPTION 'organization % must keep at least one active owner', OLD.organization_id
            USING ERRCODE = 'check_violation',
                  HINT = 'Make another member an active owner first.';
    END IF;
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;
REVOKE ALL ON FUNCTION scanflow.memberships_keep_last_owner() FROM PUBLIC;

CREATE TRIGGER memberships_immutable_columns
    BEFORE UPDATE ON scanflow.memberships
    FOR EACH ROW EXECUTE FUNCTION
        scanflow.enforce_immutable_columns('id', 'organization_id', 'user_id', 'created_at');
CREATE TRIGGER memberships_keep_last_owner
    BEFORE UPDATE OR DELETE ON scanflow.memberships
    FOR EACH ROW EXECUTE FUNCTION scanflow.memberships_keep_last_owner();
CREATE TRIGGER memberships_set_updated_at
    BEFORE UPDATE ON scanflow.memberships
    FOR EACH ROW EXECUTE FUNCTION scanflow.set_updated_at();

COMMENT ON TABLE scanflow.memberships IS
    'User ↔ organization with role and status. Created only by the registration and invitation functions (migration 004).';

-- 5. Role check used by write policies ------------------------------------------------------------
--
-- TRUE if the current user (app.user_id) has an ACTIVE membership in p_organization_id with one of
-- p_roles. SECURITY INVOKER: as scanflow_app it reads memberships through RLS, where the user's own
-- membership rows are always visible. Kept out of SELECT policies on memberships (that would
-- recurse); used only by UPDATE/DELETE policies.

CREATE FUNCTION scanflow.app_has_org_role(p_organization_id uuid, p_roles text[])
    RETURNS boolean
    LANGUAGE plpgsql
    STABLE
    SET search_path = pg_catalog
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1
        FROM scanflow.memberships m
        WHERE m.organization_id = p_organization_id
          AND m.user_id = scanflow.app_current_user_id()
          AND m.status = 'active'
          AND m.role = ANY (p_roles)
    );
END;
$$;
REVOKE ALL ON FUNCTION scanflow.app_has_org_role(uuid, text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION scanflow.app_has_org_role(uuid, text[]) TO scanflow_app;

-- 6. Row-level security, policies and grants -------------------------------------------------------

ALTER TABLE scanflow.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE scanflow.users FORCE ROW LEVEL SECURITY;
ALTER TABLE scanflow.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE scanflow.organizations FORCE ROW LEVEL SECURITY;
ALTER TABLE scanflow.organization_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE scanflow.organization_settings FORCE ROW LEVEL SECURITY;
ALTER TABLE scanflow.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE scanflow.memberships FORCE ROW LEVEL SECURITY;

-- users
-- A suspended member's profile is not visible to the other members.
CREATE POLICY users_select_self_or_active_org_members ON scanflow.users
    FOR SELECT TO scanflow_app
    USING (
        id = scanflow.app_current_user_id()
        OR (scanflow.app_current_user_id() IS NOT NULL
            AND scanflow.app_current_org_id() IS NOT NULL
            AND EXISTS (
                SELECT 1 FROM scanflow.memberships m
                WHERE m.user_id = users.id
                  AND m.organization_id = scanflow.app_current_org_id()
                  AND m.status = 'active'))
    );
CREATE POLICY users_update_self ON scanflow.users
    FOR UPDATE TO scanflow_app
    USING (id = scanflow.app_current_user_id())
    WITH CHECK (id = scanflow.app_current_user_id());

-- organizations
CREATE POLICY organizations_select_context_or_active_member ON scanflow.organizations
    FOR SELECT TO scanflow_app
    USING (
        (id = scanflow.app_current_org_id() AND scanflow.app_current_user_id() IS NOT NULL)
        OR EXISTS (
            SELECT 1 FROM scanflow.memberships m
            WHERE m.organization_id = organizations.id
              AND m.user_id = scanflow.app_current_user_id()
              AND m.status = 'active')
    );
CREATE POLICY organizations_update_owner ON scanflow.organizations
    FOR UPDATE TO scanflow_app
    USING (id = scanflow.app_current_org_id()
           AND scanflow.app_has_org_role(id, ARRAY['owner']))
    WITH CHECK (id = scanflow.app_current_org_id());

-- organization_settings: active owner of the active organization context only, for both reading
-- and writing. Members, suspended owners and owners acting in another organization see nothing.
CREATE POLICY organization_settings_select_owner ON scanflow.organization_settings
    FOR SELECT TO scanflow_app
    USING (organization_id = scanflow.app_current_org_id()
           AND scanflow.app_has_org_role(organization_id, ARRAY['owner']));
CREATE POLICY organization_settings_update_owner ON scanflow.organization_settings
    FOR UPDATE TO scanflow_app
    USING (organization_id = scanflow.app_current_org_id()
           AND scanflow.app_has_org_role(organization_id, ARRAY['owner']))
    WITH CHECK (organization_id = scanflow.app_current_org_id());

-- memberships
CREATE POLICY memberships_select_own ON scanflow.memberships
    FOR SELECT TO scanflow_app
    USING (user_id = scanflow.app_current_user_id());
CREATE POLICY memberships_select_active_org ON scanflow.memberships
    FOR SELECT TO scanflow_app
    USING (organization_id = scanflow.app_current_org_id()
           AND scanflow.app_current_user_id() IS NOT NULL);
CREATE POLICY memberships_update_owner ON scanflow.memberships
    FOR UPDATE TO scanflow_app
    USING (organization_id = scanflow.app_current_org_id()
           AND scanflow.app_has_org_role(organization_id, ARRAY['owner']))
    WITH CHECK (organization_id = scanflow.app_current_org_id());
CREATE POLICY memberships_delete_owner ON scanflow.memberships
    FOR DELETE TO scanflow_app
    USING (organization_id = scanflow.app_current_org_id()
           AND scanflow.app_has_org_role(organization_id, ARRAY['owner']));

-- Grants: column lists only (a column added later is never exposed implicitly); no INSERT or
-- TRUNCATE anywhere; no access to email, is_platform_admin, last_login_at, password_hash,
-- lockout state or plan.
REVOKE ALL ON TABLE scanflow.users, scanflow.organizations, scanflow.organization_settings,
    scanflow.memberships FROM PUBLIC;

GRANT SELECT (id, full_name, locale) ON scanflow.users TO scanflow_app;
GRANT UPDATE (full_name, locale) ON scanflow.users TO scanflow_app;

GRANT SELECT (id, name, slug, industry_code, default_locale, currency, timezone, created_at, updated_at)
    ON scanflow.organizations TO scanflow_app;
GRANT UPDATE (name, industry_code, default_locale, currency, timezone)
    ON scanflow.organizations TO scanflow_app;

GRANT SELECT (organization_id, settings, created_at, updated_at)
    ON scanflow.organization_settings TO scanflow_app;
GRANT UPDATE (settings) ON scanflow.organization_settings TO scanflow_app;

GRANT SELECT (id, organization_id, user_id, role, status, branch_scope, created_at, updated_at)
    ON scanflow.memberships TO scanflow_app;
GRANT UPDATE (role, status, branch_scope) ON scanflow.memberships TO scanflow_app;
GRANT DELETE ON scanflow.memberships TO scanflow_app;
