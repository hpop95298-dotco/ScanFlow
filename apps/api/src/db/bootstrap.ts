import { sql, type Kysely } from 'kysely';
import { createScriptKysely, withDatabase } from './kysely.js';
import {
  APP_SCHEMA,
  DATABASE_NAME_PATTERN,
  ROLE_APP,
  ROLE_AUTH_FN,
  ROLE_BOOTSTRAP,
  ROLE_OWNER,
} from './roles.js';
import { VERIFIER_PATTERN, assertAcceptablePassword, scramSha256Verifier } from './scram.js';

/**
 * Role provisioning (docs/ARCHITECTURE_PLAN.md §13.2, §13.5 "Bootstrap"). Runs as the cluster's
 * bootstrap superuser and is safe to re-run: every step either creates a missing object or
 * re-asserts the required state, then the result is verified and any deviation is an error.
 */

export interface BootstrapOptions {
  /** Connection URL of the bootstrap superuser. Its database path is ignored. */
  bootstrapUrl: string;
  /** Database to provision (created if missing). */
  database: string;
  ownerPassword: string;
  appPassword: string;
  log?: (message: string) => void;
}

export interface RoleState {
  rolname: string;
  rolsuper: boolean;
  rolinherit: boolean;
  rolcreaterole: boolean;
  rolcreatedb: boolean;
  rolcanlogin: boolean;
  rolreplication: boolean;
  rolbypassrls: boolean;
}

export interface MembershipState {
  role: string;
  member: string;
  admin_option: boolean;
  inherit_option: boolean;
  set_option: boolean;
}

export interface BootstrapReport {
  databaseCreated: boolean;
  roles: RoleState[];
  memberships: MembershipState[];
}

type Attributes = Omit<RoleState, 'rolname'>;

/**
 * Required attributes per role (§13.2). `scanflow_bootstrap` is checked, never altered: only
 * SUPERUSER and LOGIN are required. Its other attributes (initdb sets all of them, including
 * REPLICATION) are not requirements of ScanFlow and are deliberately not asserted.
 */
export const REQUIRED_ROLE_ATTRIBUTES: Record<string, Partial<Attributes>> = {
  [ROLE_BOOTSTRAP]: {
    rolsuper: true,
    rolcanlogin: true,
  },
  [ROLE_OWNER]: {
    rolsuper: false,
    rolinherit: false,
    rolcreaterole: false,
    rolcreatedb: false,
    rolcanlogin: true,
    rolreplication: false,
    rolbypassrls: false,
  },
  [ROLE_AUTH_FN]: {
    rolsuper: false,
    rolinherit: false,
    rolcreaterole: false,
    rolcreatedb: false,
    rolcanlogin: false,
    rolreplication: false,
    rolbypassrls: true,
  },
  [ROLE_APP]: {
    rolsuper: false,
    rolinherit: false,
    rolcreaterole: false,
    rolcreatedb: false,
    rolcanlogin: true,
    rolreplication: false,
    rolbypassrls: false,
  },
};

/**
 * The only role membership allowed among the ScanFlow roles: `scanflow_owner` may `SET ROLE
 * scanflow_auth_fn` (needed by migrations to hand SECURITY DEFINER functions to that owner), but
 * never inherits its privileges and cannot grant it to anyone. `scanflow_app` is a member of
 * nothing. No membership in predefined `pg_*` roles is allowed.
 */
export const REQUIRED_MEMBERSHIPS: MembershipState[] = [
  {
    role: ROLE_AUTH_FN,
    member: ROLE_OWNER,
    admin_option: false,
    inherit_option: false,
    set_option: true,
  },
];

const ROLE_CLAUSES: Record<string, string> = {
  [ROLE_OWNER]: 'LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS',
  [ROLE_AUTH_FN]:
    'NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION BYPASSRLS PASSWORD NULL',
  [ROLE_APP]: 'LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS',
};

const MANAGED_ROLES = [ROLE_OWNER, ROLE_AUTH_FN, ROLE_APP] as const;
const ALL_ROLES = [ROLE_BOOTSTRAP, ...MANAGED_ROLES];

// Arbitrary constant key: serializes concurrent bootstrap runs on one cluster.
const BOOTSTRAP_LOCK_KEY = 0x5343_4642; // "SCFB"

export async function bootstrapDatabase(options: BootstrapOptions): Promise<BootstrapReport> {
  const log = options.log ?? (() => {});
  const { database } = options;
  if (!DATABASE_NAME_PATTERN.test(database)) {
    throw new Error(`Invalid database name "${database}".`);
  }
  assertAcceptablePassword('SCANFLOW_OWNER_PASSWORD', options.ownerPassword);
  assertAcceptablePassword('SCANFLOW_APP_PASSWORD', options.appPassword);
  if (options.ownerPassword === options.appPassword) {
    throw new Error('SCANFLOW_OWNER_PASSWORD and SCANFLOW_APP_PASSWORD must differ.');
  }

  const maintenance = createScriptKysely(
    withDatabase(options.bootstrapUrl, 'postgres'),
    'scanflow-bootstrap',
  );
  let databaseCreated = false;
  try {
    await assertSuperuser(maintenance);

    // 1. Cluster-wide roles, passwords and memberships — one transaction.
    await maintenance.transaction().execute(async (trx) => {
      await sql`SELECT pg_advisory_xact_lock(${BOOTSTRAP_LOCK_KEY})`.execute(trx);
      for (const role of MANAGED_ROLES) {
        const exists = await sql<{ exists: boolean }>`
          SELECT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = ${role}) AS exists
        `.execute(trx);
        if (!exists.rows[0]?.exists) {
          await sql`CREATE ROLE ${sql.id(role)}`.execute(trx);
          log(`created role ${role}`);
        }
        await sql`ALTER ROLE ${sql.id(role)} WITH ${sql.raw(ROLE_CLAUSES[role]!)} CONNECTION LIMIT -1 VALID UNTIL 'infinity'`.execute(
          trx,
        );
      }
      await setPassword(trx, ROLE_OWNER, options.ownerPassword);
      await setPassword(trx, ROLE_APP, options.appPassword);
      await sql`GRANT ${sql.id(ROLE_AUTH_FN)} TO ${sql.id(ROLE_OWNER)} WITH INHERIT FALSE, SET TRUE, ADMIN FALSE`.execute(
        trx,
      );
    });
    log(`roles ${MANAGED_ROLES.join(', ')}: attributes and passwords applied`);

    // 2. Database — CREATE DATABASE cannot run inside a transaction.
    const dbExists = await sql<{ exists: boolean }>`
      SELECT EXISTS (SELECT 1 FROM pg_catalog.pg_database WHERE datname = ${database}) AS exists
    `.execute(maintenance);
    if (!dbExists.rows[0]?.exists) {
      await sql`CREATE DATABASE ${sql.id(database)} WITH OWNER ${sql.id(ROLE_OWNER)} ENCODING 'UTF8' TEMPLATE template0`.execute(
        maintenance,
      );
      databaseCreated = true;
      log(`created database ${database}`);
    }
    await sql`ALTER DATABASE ${sql.id(database)} OWNER TO ${sql.id(ROLE_OWNER)}`.execute(
      maintenance,
    );
  } finally {
    await maintenance.destroy();
  }

  // 3. Database-level privileges, schema and defaults — inside the target database.
  const target = createScriptKysely(
    withDatabase(options.bootstrapUrl, database),
    'scanflow-bootstrap',
  );
  try {
    await target.transaction().execute(async (trx) => {
      const db = sql.id(database);
      const schema = sql.id(APP_SCHEMA);
      const owner = sql.id(ROLE_OWNER);
      const authFn = sql.id(ROLE_AUTH_FN);
      const app = sql.id(ROLE_APP);
      const statements = [
        // Nobody but the listed roles may connect or create temporary tables.
        sql`REVOKE ALL ON DATABASE ${db} FROM PUBLIC`,
        sql`GRANT CONNECT ON DATABASE ${db} TO ${app}`,
        // `public` stays empty and unusable; all objects live in the application schema.
        sql`REVOKE ALL ON SCHEMA public FROM PUBLIC`,
        sql`CREATE SCHEMA IF NOT EXISTS ${schema} AUTHORIZATION ${owner}`,
        sql`ALTER SCHEMA ${schema} OWNER TO ${owner}`,
        sql`REVOKE ALL ON SCHEMA ${schema} FROM PUBLIC`,
        sql`GRANT USAGE ON SCHEMA ${schema} TO ${app}, ${authFn}`,
        sql`ALTER ROLE ${owner} IN DATABASE ${db} SET search_path = ${schema}`,
        sql`ALTER ROLE ${app} IN DATABASE ${db} SET search_path = ${schema}`,
        // Functions are executable by PUBLIC by default; ScanFlow grants EXECUTE explicitly.
        sql`ALTER DEFAULT PRIVILEGES FOR ROLE ${owner} REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC`,
        sql`ALTER DEFAULT PRIVILEGES FOR ROLE ${authFn} REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC`,
      ];
      for (const statement of statements) {
        await statement.execute(trx);
      }
    });
    log(`database ${database}: privileges, schema "${APP_SCHEMA}" and defaults applied`);

    const report = await verifyRoles(target);
    return { databaseCreated, ...report };
  } finally {
    await target.destroy();
  }
}

async function assertSuperuser(db: Kysely<unknown>): Promise<void> {
  const result = await sql<{ rolsuper: boolean }>`
    SELECT rolsuper FROM pg_catalog.pg_roles WHERE rolname = current_user
  `.execute(db);
  if (!result.rows[0]?.rolsuper) {
    throw new Error('db:bootstrap must connect as the bootstrap superuser.');
  }
}

async function setPassword(db: Kysely<unknown>, role: string, password: string): Promise<void> {
  const verifier = scramSha256Verifier(password);
  if (!VERIFIER_PATTERN.test(verifier)) {
    throw new Error('Internal error: malformed SCRAM verifier.');
  }
  await sql`ALTER ROLE ${sql.id(role)} PASSWORD ${sql.lit(verifier)}`.execute(db);
}

/** Reads the actual role state and throws if it differs from §13.2 in any way. */
export async function verifyRoles(
  db: Kysely<unknown>,
): Promise<Omit<BootstrapReport, 'databaseCreated'>> {
  const roles = (
    await sql<RoleState>`
      SELECT rolname, rolsuper, rolinherit, rolcreaterole, rolcreatedb, rolcanlogin,
             rolreplication, rolbypassrls
      FROM pg_catalog.pg_roles
      WHERE rolname IN (${sql.join(ALL_ROLES)})
      ORDER BY rolname
    `.execute(db)
  ).rows;

  const memberships = (
    await sql<MembershipState>`
      SELECT r.rolname AS role, m.rolname AS member, am.admin_option, am.inherit_option,
             am.set_option
      FROM pg_catalog.pg_auth_members am
      JOIN pg_catalog.pg_roles r ON r.oid = am.roleid
      JOIN pg_catalog.pg_roles m ON m.oid = am.member
      WHERE r.rolname IN (${sql.join(MANAGED_ROLES)}) OR m.rolname IN (${sql.join(MANAGED_ROLES)})
      ORDER BY r.rolname, m.rolname
    `.execute(db)
  ).rows;

  const problems: string[] = [];
  for (const [name, required] of Object.entries(REQUIRED_ROLE_ATTRIBUTES)) {
    const actual = roles.find((role) => role.rolname === name);
    if (!actual) {
      problems.push(`role ${name} is missing`);
      continue;
    }
    for (const [attribute, value] of Object.entries(required)) {
      if (actual[attribute as keyof Attributes] !== value) {
        problems.push(`role ${name}: ${attribute} must be ${value}`);
      }
    }
  }
  const key = (m: MembershipState) => JSON.stringify(m);
  const expected = new Set(REQUIRED_MEMBERSHIPS.map(key));
  const actualKeys = new Set(memberships.map(key));
  for (const membership of memberships) {
    if (!expected.has(key(membership))) {
      problems.push(`unexpected membership: ${key(membership)}`);
    }
  }
  for (const membership of REQUIRED_MEMBERSHIPS) {
    if (!actualKeys.has(key(membership))) {
      problems.push(`missing membership: ${key(membership)}`);
    }
  }
  if (problems.length > 0) {
    throw new Error(`Database role verification failed:\n  - ${problems.join('\n  - ')}`);
  }
  return { roles, memberships };
}
