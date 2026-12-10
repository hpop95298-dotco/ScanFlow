import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { sql, type Kysely, type RawBuilder } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { REQUIRED_MEMBERSHIPS, REQUIRED_ROLE_ATTRIBUTES, bootstrapDatabase } from './bootstrap.js';
import { DEFAULT_MIGRATIONS_DIR } from './cli/common.js';
import { createScriptKysely, withDatabase } from './kysely.js';
import { checksumOf, loadMigrations, runMigrations } from './migrations.js';
import { ROLE_APP, ROLE_AUTH_FN, ROLE_OWNER } from './roles.js';

/**
 * Phase 1 integration tests against a real PostgreSQL 16, in the dedicated `scanflow_test`
 * database only (dropped and re-provisioned at the start of every run).
 */
const TEST_DB = 'scanflow_test';

const env = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set for the database tests.`);
  return value;
};
const bootstrapUrl = env('BOOTSTRAP_DATABASE_URL');
const ownerPassword = env('SCANFLOW_OWNER_PASSWORD');
const appPassword = env('SCANFLOW_APP_PASSWORD');

function urlFor(role: string, password: string): string {
  const url = new URL(withDatabase(bootstrapUrl, TEST_DB));
  url.username = role;
  url.password = password;
  return url.toString();
}
const ownerUrl = urlFor(ROLE_OWNER, ownerPassword);
const appUrl = urlFor(ROLE_APP, appPassword);
const superUrl = withDatabase(bootstrapUrl, TEST_DB);

const opened: Kysely<unknown>[] = [];
function connect(url: string, name = 'scanflow-dbtest'): Kysely<unknown> {
  const db = createScriptKysely<unknown>(url, name);
  opened.push(db);
  return db;
}

async function rows<T>(db: Kysely<unknown>, query: RawBuilder<T>): Promise<T[]> {
  return (await query.execute(db)).rows;
}

const UUID = '0193b3a4-6c1e-7cc2-9e1a-3f5d2b7c8a90';
let tempDir = '';

beforeAll(async () => {
  const maintenance = createScriptKysely<unknown>(
    withDatabase(bootstrapUrl, 'postgres'),
    'scanflow-dbtest',
  );
  try {
    await sql`DROP DATABASE IF EXISTS ${sql.id(TEST_DB)} WITH (FORCE)`.execute(maintenance);
  } finally {
    await maintenance.destroy();
  }
  tempDir = await mkdtemp(path.join(tmpdir(), 'scanflow-migrations-'));
});

afterAll(async () => {
  await Promise.all(opened.map((db) => db.destroy()));
  if (tempDir) await rm(tempDir, { recursive: true, force: true });
});

describe('db:bootstrap', () => {
  const options = { bootstrapUrl, database: TEST_DB, ownerPassword, appPassword };

  it('creates the database on the first run and converges on re-runs', async () => {
    const first = await bootstrapDatabase(options);
    const second = await bootstrapDatabase(options);
    expect(first.databaseCreated).toBe(true);
    expect(second.databaseCreated).toBe(false);
    expect(second.roles).toEqual(first.roles);
    expect(second.memberships).toEqual(first.memberships);
  });

  it('gives every role exactly the §13.2 attributes', async () => {
    const report = await bootstrapDatabase(options);
    for (const [name, attributes] of Object.entries(REQUIRED_ROLE_ATTRIBUTES)) {
      // Managed roles list all seven attributes; scanflow_bootstrap only SUPERUSER and LOGIN.
      expect(report.roles.find((role) => role.rolname === name)).toMatchObject({
        rolname: name,
        ...attributes,
      });
    }
  });

  it('allows only owner → auth_fn membership, without INHERIT or ADMIN', async () => {
    const report = await bootstrapDatabase(options);
    expect(report.memberships).toEqual(REQUIRED_MEMBERSHIPS);
  });

  it('sets working passwords for the login roles; scanflow_auth_fn cannot log in', async () => {
    const [owner] = await rows(connect(ownerUrl), sql<{ u: string }>`SELECT current_user AS u`);
    const [app] = await rows(connect(appUrl), sql<{ u: string }>`SELECT current_user AS u`);
    expect(owner?.u).toBe(ROLE_OWNER);
    expect(app?.u).toBe(ROLE_APP);
    const authFn = connect(urlFor(ROLE_AUTH_FN, 'not-a-login-role-password'));
    await expect(sql`SELECT 1`.execute(authFn)).rejects.toMatchObject({
      code: expect.stringMatching(/^28/),
    });
  });

  it('locks down database and schema privileges', async () => {
    const su = connect(superUrl);
    const [state] = await rows(
      su,
      sql<{
        db_owner: string;
        schema_owner: string;
        public_db_privs: number;
        public_schema_privs: number;
        public_app_schema_privs: number;
        app_db_create: boolean;
        app_db_temp: boolean;
        app_db_connect: boolean;
        app_schema_create: boolean;
        app_schema_usage: boolean;
        app_public_usage: boolean;
      }>`
        SELECT
          pg_get_userbyid(d.datdba) AS db_owner,
          (SELECT pg_get_userbyid(nspowner) FROM pg_namespace WHERE nspname = 'scanflow') AS schema_owner,
          (SELECT count(*)::int FROM aclexplode(d.datacl) a WHERE a.grantee = 0) AS public_db_privs,
          (SELECT count(*)::int FROM pg_namespace n, aclexplode(n.nspacl) a
             WHERE n.nspname = 'public' AND a.grantee = 0) AS public_schema_privs,
          (SELECT count(*)::int FROM pg_namespace n, aclexplode(n.nspacl) a
             WHERE n.nspname = 'scanflow' AND a.grantee = 0) AS public_app_schema_privs,
          has_database_privilege('scanflow_app', d.oid, 'CREATE') AS app_db_create,
          has_database_privilege('scanflow_app', d.oid, 'TEMP') AS app_db_temp,
          has_database_privilege('scanflow_app', d.oid, 'CONNECT') AS app_db_connect,
          has_schema_privilege('scanflow_app', 'scanflow', 'CREATE') AS app_schema_create,
          has_schema_privilege('scanflow_app', 'scanflow', 'USAGE') AS app_schema_usage,
          has_schema_privilege('scanflow_app', 'public', 'USAGE') AS app_public_usage
        FROM pg_database d WHERE d.datname = current_database()
      `,
    );
    expect(state).toEqual({
      db_owner: ROLE_OWNER,
      schema_owner: ROLE_OWNER,
      public_db_privs: 0,
      public_schema_privs: 0,
      public_app_schema_privs: 0,
      app_db_create: false,
      app_db_temp: false,
      app_db_connect: true,
      app_schema_create: false,
      app_schema_usage: true,
      app_public_usage: false,
    });
  });
});

describe('db:migrate', () => {
  it('applies every migration on a fresh database and nothing on a re-run', async () => {
    const files = await loadMigrations(DEFAULT_MIGRATIONS_DIR);
    const first = await runMigrations({ url: ownerUrl, directory: DEFAULT_MIGRATIONS_DIR });
    expect(first.applied.map((file) => file.fileName)).toEqual(files.map((file) => file.fileName));
    expect(first.applied[0]?.fileName).toBe('001_foundations.sql');
    expect(first.alreadyApplied).toBe(0);

    const second = await runMigrations({ url: ownerUrl, directory: DEFAULT_MIGRATIONS_DIR });
    expect(second.applied).toEqual([]);
    expect(second.alreadyApplied).toBe(files.length);
  });

  it('records the SHA-256 checksum of every normalized file', async () => {
    const files = await loadMigrations(DEFAULT_MIGRATIONS_DIR);
    const content = await readFile(
      path.join(DEFAULT_MIGRATIONS_DIR, '001_foundations.sql'),
      'utf8',
    );
    const recorded = await rows(
      connect(ownerUrl),
      sql<{ version: number; name: string; checksum: string }>`
        SELECT version, name, checksum FROM scanflow.schema_migrations ORDER BY version
      `,
    );
    expect(recorded[0]).toEqual({ version: 1, name: 'foundations', checksum: checksumOf(content) });
    expect(recorded).toEqual(
      files.map((file) => ({ version: file.version, name: file.name, checksum: file.checksum })),
    );
  });

  it('refuses to run when an applied migration file was modified', async () => {
    const dir = path.join(tempDir, 'tampered');
    await cp(DEFAULT_MIGRATIONS_DIR, dir, { recursive: true });
    const file = path.join(dir, '001_foundations.sql');
    await writeFile(file, `${await readFile(file, 'utf8')}\n-- edited after being applied\n`);
    await writeFile(
      path.join(dir, '999_next.sql'),
      'CREATE TABLE scanflow.tamper_probe (id int);\n',
    );

    await expect(runMigrations({ url: ownerUrl, directory: dir })).rejects.toThrow(
      /checksum mismatch for applied migration 001_foundations\.sql/,
    );
    const [probe] = await rows(
      connect(ownerUrl),
      sql<{ t: string | null }>`SELECT to_regclass('scanflow.tamper_probe')::text AS t`,
    );
    expect(probe?.t).toBeNull();
  });

  it('rolls back a failing migration completely, including its bookkeeping row', async () => {
    const dir = path.join(tempDir, 'failing');
    await cp(DEFAULT_MIGRATIONS_DIR, dir, { recursive: true });
    await writeFile(
      path.join(dir, '999_broken.sql'),
      'CREATE TABLE scanflow.rollback_probe (id int);\nINSERT INTO scanflow.rollback_probe VALUES (1);\nSELECT 1 / 0;\n',
    );

    await expect(runMigrations({ url: ownerUrl, directory: dir })).rejects.toMatchObject({
      code: '22012',
    });
    const owner = connect(ownerUrl);
    const [probe] = await rows(
      owner,
      sql<{ t: string | null }>`SELECT to_regclass('scanflow.rollback_probe')::text AS t`,
    );
    expect(probe?.t).toBeNull();
    const versions = await rows(
      owner,
      sql<{ version: number }>`SELECT version FROM scanflow.schema_migrations ORDER BY version`,
    );
    const files = await loadMigrations(DEFAULT_MIGRATIONS_DIR);
    expect(versions).toEqual(files.map((file) => ({ version: file.version })));
  });

  it('refuses to run while another run holds the migration lock', async () => {
    const holder = connect(ownerUrl, 'scanflow-dbtest-lock');
    await holder.connection().execute(async (conn) => {
      await sql`SELECT pg_advisory_lock(${0x5343_414e}, 1)`.execute(conn);
      try {
        await expect(
          runMigrations({ url: ownerUrl, directory: DEFAULT_MIGRATIONS_DIR }),
        ).rejects.toThrow(/holds the migration lock/);
      } finally {
        await sql`SELECT pg_advisory_unlock(${0x5343_414e}, 1)`.execute(conn);
      }
    });
    // Lock released: a normal run succeeds again.
    const result = await runMigrations({ url: ownerUrl, directory: DEFAULT_MIGRATIONS_DIR });
    expect(result.applied).toEqual([]);
  });

  it('refuses to run as a superuser', async () => {
    await expect(
      runMigrations({ url: superUrl, directory: DEFAULT_MIGRATIONS_DIR }),
    ).rejects.toThrow(/refuses to run as a superuser/);
  });

  it('serializes concurrent runs without applying anything twice', async () => {
    const results = await Promise.allSettled([
      runMigrations({ url: ownerUrl, directory: DEFAULT_MIGRATIONS_DIR }),
      runMigrations({ url: ownerUrl, directory: DEFAULT_MIGRATIONS_DIR }),
    ]);
    for (const result of results) {
      if (result.status === 'fulfilled') expect(result.value.applied).toEqual([]);
      else expect(String(result.reason)).toMatch(/holds the migration lock/);
    }
    const files = await loadMigrations(DEFAULT_MIGRATIONS_DIR);
    const [count] = await rows(
      connect(ownerUrl),
      sql<{ n: number }>`SELECT count(*)::int AS n FROM scanflow.schema_migrations`,
    );
    expect(count?.n).toBe(files.length);
  });
});

describe('migration 001 objects', () => {
  it('creates its objects, and every object in the schema is owned by scanflow_owner', async () => {
    const objects = await rows(
      connect(superUrl),
      sql<{ kind: string; name: string; owner: string }>`
        SELECT 'relation' AS kind, c.relname AS name, pg_get_userbyid(c.relowner) AS owner
        FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'scanflow' AND c.relkind IN ('r', 'p', 'v', 'm', 'S', 'f')
        UNION ALL
        SELECT 'function', p.proname, pg_get_userbyid(p.proowner)
        FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'scanflow'
        ORDER BY 1, 2
      `,
    );
    expect(objects).toEqual(
      expect.arrayContaining([
        { kind: 'function', name: 'app_current_org_id', owner: ROLE_OWNER },
        { kind: 'function', name: 'app_current_user_id', owner: ROLE_OWNER },
        { kind: 'function', name: 'reject_modification', owner: ROLE_OWNER },
        { kind: 'relation', name: 'schema_migrations', owner: ROLE_OWNER },
      ]),
    );
    expect(objects.filter((object) => object.owner !== ROLE_OWNER)).toEqual([]);
  });

  it('scanflow_app owns nothing in the database', async () => {
    const [owned] = await rows(
      connect(superUrl),
      sql<{ n: number }>`
        SELECT (SELECT count(*) FROM pg_class WHERE relowner = r.oid)
             + (SELECT count(*) FROM pg_proc WHERE proowner = r.oid)
             + (SELECT count(*) FROM pg_namespace WHERE nspowner = r.oid)
             + (SELECT count(*) FROM pg_type WHERE typowner = r.oid)
             + (SELECT count(*) FROM pg_database WHERE datdba = r.oid) AS n
        FROM pg_roles r WHERE r.rolname = 'scanflow_app'
      `,
    );
    expect(Number(owned?.n)).toBe(0);
  });

  it('grants PUBLIC nothing; SECURITY DEFINER functions (none yet) pin search_path', async () => {
    const su = connect(superUrl);
    const publicGrants = await rows(
      su,
      sql<{ name: string }>`
        SELECT p.proname AS name FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'scanflow'
          AND (p.proacl IS NULL OR EXISTS (SELECT 1 FROM aclexplode(p.proacl) a WHERE a.grantee = 0))
        UNION ALL
        SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'scanflow'
          AND EXISTS (SELECT 1 FROM aclexplode(c.relacl) a WHERE a.grantee = 0)
      `,
    );
    expect(publicGrants).toEqual([]);

    const unsafeDefiners = await rows(
      su,
      sql<{ name: string }>`
        SELECT p.proname AS name FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'scanflow' AND p.prosecdef
          AND NOT EXISTS (SELECT 1 FROM unnest(p.proconfig) c WHERE c LIKE 'search_path=%')
      `,
    );
    expect(unsafeDefiners).toEqual([]);
  });

  it('scanflow_app has no DDL, no bookkeeping access and cannot switch role', async () => {
    const app = connect(appUrl);
    for (const statement of [
      sql`CREATE TABLE scanflow.app_probe (id int)`,
      sql`CREATE TABLE public.app_probe (id int)`,
      sql`CREATE TEMP TABLE app_probe (id int)`,
      sql`CREATE SCHEMA app_probe`,
      sql`SELECT * FROM scanflow.schema_migrations`,
      sql`SET ROLE scanflow_auth_fn`,
      sql`SET ROLE scanflow_owner`,
      sql`DROP FUNCTION scanflow.app_current_org_id()`,
    ]) {
      await expect(statement.execute(app)).rejects.toMatchObject({ code: '42501' });
    }
  });

  it('only the migration role can SET ROLE scanflow_auth_fn, and inherits nothing from it', async () => {
    const owner = connect(ownerUrl);
    await owner.connection().execute(async (conn) => {
      const [before] = await rows(
        conn,
        sql<{ bypass: boolean }>`
          SELECT rolbypassrls AS bypass FROM pg_roles WHERE rolname = current_user
        `,
      );
      expect(before?.bypass).toBe(false);
      await sql`SET ROLE scanflow_auth_fn`.execute(conn);
      const [during] = await rows(conn, sql<{ u: string }>`SELECT current_user AS u`);
      expect(during?.u).toBe(ROLE_AUTH_FN);
      await sql`RESET ROLE`.execute(conn);
    });
    const [privs] = await rows(
      connect(superUrl),
      sql<{ owner_usage_via_auth_fn: boolean; app_member: boolean }>`
        SELECT pg_has_role('scanflow_owner', 'scanflow_auth_fn', 'USAGE') AS owner_usage_via_auth_fn,
               pg_has_role('scanflow_app', 'scanflow_auth_fn', 'MEMBER') AS app_member
      `,
    );
    expect(privs).toEqual({ owner_usage_via_auth_fn: false, app_member: false });
  });
});

describe('request context helpers (as scanflow_app)', () => {
  type Ctx = { user_id: string | null; org_id: string | null };
  const read = sql<Ctx>`
    SELECT scanflow.app_current_user_id()::text AS user_id,
           scanflow.app_current_org_id()::text AS org_id
  `;

  it('return NULL when no context is set (fail closed)', async () => {
    expect(await rows(connect(appUrl), read)).toEqual([{ user_id: null, org_id: null }]);
  });

  it('return NULL for empty values and the values themselves when set', async () => {
    const app = connect(appUrl);
    await app.transaction().execute(async (trx) => {
      await sql`SELECT set_config('app.user_id', '', true), set_config('app.org_id', '', true)`.execute(
        trx,
      );
      expect(await rows(trx, read)).toEqual([{ user_id: null, org_id: null }]);
      await sql`SELECT set_config('app.user_id', ${UUID}, true), set_config('app.org_id', ${UUID}, true)`.execute(
        trx,
      );
      expect(await rows(trx, read)).toEqual([{ user_id: UUID, org_id: UUID }]);
    });
  });

  it('raise an error for malformed values instead of matching anything', async () => {
    const app = connect(appUrl);
    await expect(
      app.transaction().execute(async (trx) => {
        await sql`SELECT set_config('app.org_id', 'not-a-uuid', true)`.execute(trx);
        await read.execute(trx);
      }),
    ).rejects.toMatchObject({ code: '22P02' });
  });

  it('do not leak context to the next transaction on the same connection', async () => {
    const app = connect(appUrl); // pool of one connection: both transactions share a session
    const pids: number[] = [];
    await app.transaction().execute(async (trx) => {
      await sql`SELECT set_config('app.user_id', ${UUID}, true), set_config('app.org_id', ${UUID}, true)`.execute(
        trx,
      );
      pids.push((await rows(trx, sql<{ pid: number }>`SELECT pg_backend_pid() AS pid`))[0]!.pid);
    });
    await expect(
      app.transaction().execute(async (trx) => {
        await sql`SELECT set_config('app.org_id', ${UUID}, true)`.execute(trx);
        throw new Error('rolled back');
      }),
    ).rejects.toThrow('rolled back');
    const [after] = await rows(
      app,
      sql<Ctx & { pid: number }>`
      SELECT scanflow.app_current_user_id()::text AS user_id,
             scanflow.app_current_org_id()::text AS org_id, pg_backend_pid() AS pid
    `,
    );
    expect(after).toEqual({ user_id: null, org_id: null, pid: pids[0] });
  });
});

describe('reject_modification()', () => {
  it('blocks UPDATE, DELETE and TRUNCATE on a table it guards', async () => {
    const owner = connect(ownerUrl);
    const rollback = new Error('rollback probe');
    await expect(
      owner.transaction().execute(async (trx) => {
        await sql`CREATE TABLE scanflow.append_probe (id int)`.execute(trx);
        await sql`INSERT INTO scanflow.append_probe VALUES (1)`.execute(trx);
        await sql`
          CREATE TRIGGER append_probe_no_change BEFORE UPDATE OR DELETE ON scanflow.append_probe
          FOR EACH ROW EXECUTE FUNCTION scanflow.reject_modification()
        `.execute(trx);
        await sql`
          CREATE TRIGGER append_probe_no_truncate BEFORE TRUNCATE ON scanflow.append_probe
          FOR EACH STATEMENT EXECUTE FUNCTION scanflow.reject_modification()
        `.execute(trx);
        for (const statement of [
          'UPDATE scanflow.append_probe SET id = 2',
          'DELETE FROM scanflow.append_probe',
          'TRUNCATE scanflow.append_probe',
        ]) {
          await sql`SAVEPOINT probe`.execute(trx);
          await expect(sql.raw(statement).execute(trx)).rejects.toMatchObject({
            code: '42501',
            message: expect.stringMatching(/append-only/),
          });
          await sql`ROLLBACK TO SAVEPOINT probe`.execute(trx);
        }
        await sql`INSERT INTO scanflow.append_probe VALUES (2)`.execute(trx);
        throw rollback;
      }),
    ).rejects.toBe(rollback);
  });
});
