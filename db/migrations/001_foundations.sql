-- 001 — Foundations (docs/ARCHITECTURE_PLAN.md §13.5)
--
-- Runs as scanflow_owner in one transaction (apps/api/src/db/migrations.ts). Creates no tenant
-- tables: users, organizations, memberships, invitations, tokens and activity_log arrive in
-- 002–005, each together with ENABLE + FORCE ROW LEVEL SECURITY, policies and grants.
--
-- Contents:
--   1. scanflow.schema_migrations — migration bookkeeping (no access for scanflow_app).
--   2. scanflow.app_current_user_id() / scanflow.app_current_org_id() — fail-closed context.
--   3. scanflow.reject_modification() — reusable trigger function for append-only tables.

-- 1. Migration bookkeeping ---------------------------------------------------------------------

CREATE TABLE scanflow.schema_migrations (
    version      integer     PRIMARY KEY CHECK (version > 0),
    name         text        NOT NULL CHECK (name ~ '^[a-z0-9_]+$'),
    checksum     text        NOT NULL CHECK (checksum ~ '^[0-9a-f]{64}$'),
    applied_at   timestamptz NOT NULL DEFAULT pg_catalog.now(),
    execution_ms integer     NOT NULL CHECK (execution_ms >= 0)
);

REVOKE ALL ON TABLE scanflow.schema_migrations FROM PUBLIC;

COMMENT ON TABLE scanflow.schema_migrations IS
    'Applied migrations with SHA-256 checksums of the normalized SQL files. Written only by the migration runner (scanflow_owner).';

-- 2. Request context helpers -------------------------------------------------------------------
--
-- The API sets these only with set_config(..., true) inside a transaction: app.user_id from the
-- verified access token, then app.org_id from a verified ACTIVE membership (§13.3). A missing or
-- empty setting yields NULL, so policies comparing against it match no rows (fail closed).
-- A malformed value raises invalid_text_representation instead of matching anything.
--
-- SQL-standard bodies are resolved when the function is created, and every reference is
-- schema-qualified, so callers' search_path cannot change their meaning. Not SECURITY DEFINER.

CREATE FUNCTION scanflow.app_current_user_id()
    RETURNS uuid
    LANGUAGE sql
    STABLE
    PARALLEL SAFE
RETURN NULLIF(pg_catalog.current_setting('app.user_id', true), '')::pg_catalog.uuid;

CREATE FUNCTION scanflow.app_current_org_id()
    RETURNS uuid
    LANGUAGE sql
    STABLE
    PARALLEL SAFE
RETURN NULLIF(pg_catalog.current_setting('app.org_id', true), '')::pg_catalog.uuid;

COMMENT ON FUNCTION scanflow.app_current_user_id() IS
    'Verified user of the current transaction (app.user_id), or NULL when unset/empty.';
COMMENT ON FUNCTION scanflow.app_current_org_id() IS
    'Organization of the current transaction (app.org_id, from a verified active membership), or NULL when unset/empty.';

REVOKE ALL ON FUNCTION scanflow.app_current_user_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION scanflow.app_current_org_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION scanflow.app_current_user_id() TO scanflow_app;
GRANT EXECUTE ON FUNCTION scanflow.app_current_org_id() TO scanflow_app;

-- 3. Append-only guard -------------------------------------------------------------------------
--
-- Attached later as BEFORE UPDATE OR DELETE (row) and BEFORE TRUNCATE (statement) triggers on
-- ledger and log tables, in addition to scanflow_app never receiving UPDATE/DELETE on them.

CREATE FUNCTION scanflow.reject_modification()
    RETURNS trigger
    LANGUAGE plpgsql
    SET search_path = pg_catalog
AS $$
BEGIN
    RAISE EXCEPTION '%.% is append-only: % is not allowed', TG_TABLE_SCHEMA, TG_TABLE_NAME, TG_OP
        USING ERRCODE = 'insufficient_privilege';
END;
$$;

COMMENT ON FUNCTION scanflow.reject_modification() IS
    'Trigger function: rejects UPDATE, DELETE and TRUNCATE on append-only tables.';

REVOKE ALL ON FUNCTION scanflow.reject_modification() FROM PUBLIC;
