import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { sql, type Kysely, type RawBuilder } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEFAULT_MIGRATIONS_DIR } from './cli/common.js';
import {
  Connections,
  FIXTURE_PASSWORD_HASH,
  appUrl,
  ownerUrl,
  resetTestDatabase,
  rows,
  superUrl,
  uuidv7,
} from './dbtest-support.js';
import { runMigrations } from './migrations.js';
import { ROLE_APP, ROLE_OWNER } from './roles.js';

/**
 * Migration 002 (identity core) against a real PostgreSQL 16 in `scanflow_test`.
 * Every authorization assertion runs as scanflow_app; fixtures are written by the bootstrap
 * superuser, because scanflow_owner is subject to FORCE ROW LEVEL SECURITY and has no policies.
 */
const conns = new Connections();
let tempDir = '';
let su: Kysely<unknown>;
let app: Kysely<unknown>;

type Ctx = { user?: string; org?: string };

/** Runs `fn` as scanflow_app in one transaction with the given request context. */
async function asApp<T>(
  ctx: Ctx,
  fn: (trx: Kysely<unknown>) => Promise<T>,
  db: Kysely<unknown> = app,
): Promise<T> {
  return db.transaction().execute(async (trx) => {
    if (ctx.user) await sql`SELECT set_config('app.user_id', ${ctx.user}, true)`.execute(trx);
    if (ctx.org) await sql`SELECT set_config('app.org_id', ${ctx.org}, true)`.execute(trx);
    return fn(trx);
  });
}

async function affected(db: Kysely<unknown>, query: RawBuilder<unknown>): Promise<number> {
  return Number((await query.execute(db)).numAffectedRows ?? 0n);
}

const ids = <T extends { id: string }>(list: T[]) => list.map((row) => row.id).sort();

beforeAll(async () => {
  await resetTestDatabase();
  tempDir = await mkdtemp(path.join(tmpdir(), 'scanflow-identity-'));
  // Start from 001 only, so the tests below can exercise applying 002.
  const only001 = path.join(tempDir, 'only-001');
  await cp(DEFAULT_MIGRATIONS_DIR, only001, {
    recursive: true,
    filter: (source) => !source.endsWith('.sql') || source.endsWith('001_foundations.sql'),
  });
  await runMigrations({ url: ownerUrl, directory: only001 });
  su = conns.connect(superUrl, 'scanflow-dbtest-fixtures');
  app = conns.connect(appUrl, 'scanflow-dbtest-app');
});

afterAll(async () => {
  await conns.closeAll();
  if (tempDir) await rm(tempDir, { recursive: true, force: true });
});

describe('migration 002 safety', () => {
  const tableNames = () =>
    rows(
      su,
      sql<{ name: string }>`
        SELECT c.relname AS name FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'scanflow' AND c.relkind = 'r' ORDER BY 1
      `,
    );
  const versions = () =>
    rows(su, sql<{ version: number }>`SELECT version FROM scanflow.schema_migrations ORDER BY 1`);

  it('rolls back completely when a statement near the end fails (here: a grant)', async () => {
    const dir = path.join(tempDir, 'broken-002');
    await cp(DEFAULT_MIGRATIONS_DIR, dir, { recursive: true });
    const file = path.join(dir, '002_identity_core.sql');
    await writeFile(
      file,
      `${await readFile(file, 'utf8')}\nGRANT SELECT ON scanflow.users TO scanflow_no_such_role;\n`,
    );
    await expect(runMigrations({ url: ownerUrl, directory: dir })).rejects.toMatchObject({
      code: '42704',
    });
    expect(await tableNames()).toEqual([{ name: 'schema_migrations' }]);
    expect(await versions()).toEqual([{ version: 1 }]);
    const [fns] = await rows(
      su,
      sql<{ n: number }>`
        SELECT count(*)::int AS n FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'scanflow' AND p.proname IN ('app_has_org_role', 'set_updated_at')
      `,
    );
    expect(fns?.n).toBe(0);
  });

  it('applies 002, then detects it as already applied', async () => {
    const first = await runMigrations({ url: ownerUrl, directory: DEFAULT_MIGRATIONS_DIR });
    expect(first.applied.map((file) => file.fileName)).toEqual(['002_identity_core.sql']);
    expect(first.alreadyApplied).toBe(1);
    const second = await runMigrations({ url: ownerUrl, directory: DEFAULT_MIGRATIONS_DIR });
    expect(second.applied).toEqual([]);
    expect(second.alreadyApplied).toBe(2);
    expect(await tableNames()).toEqual([
      { name: 'memberships' },
      { name: 'organization_settings' },
      { name: 'organizations' },
      { name: 'schema_migrations' },
      { name: 'users' },
    ]);
  });

  it('refuses to run if applied migration 002 was modified', async () => {
    const dir = path.join(tempDir, 'tampered-002');
    await cp(DEFAULT_MIGRATIONS_DIR, dir, { recursive: true });
    const file = path.join(dir, '002_identity_core.sql');
    await writeFile(file, `${await readFile(file, 'utf8')}\n-- edited after being applied\n`);
    await expect(runMigrations({ url: ownerUrl, directory: dir })).rejects.toThrow(
      /checksum mismatch for applied migration 002_identity_core\.sql/,
    );
  });
});

// ---------------------------------------------------------------------------------------------
// Fixtures: organizations A, B (+ R, C, D, M for owner-invariant tests) and their users.

const org = {
  A: uuidv7(),
  B: uuidv7(),
  R: uuidv7(),
  C: uuidv7(),
  D: uuidv7(),
  M: uuidv7(),
  S1: uuidv7(), // settings tests: sx is a viewer here
  S2: uuidv7(), // settings tests: sx is the owner here
};
const user = {
  uA: uuidv7(), // owner of A
  mA: uuidv7(), // inventory_manager in A
  vA: uuidv7(), // viewer in A
  uB: uuidv7(), // owner of B
  wB: uuidv7(), // warehouse_staff in B
  sB: uuidv7(), // SUSPENDED owner in B
  uAB: uuidv7(), // inventory_manager in A, viewer in B
  uX: uuidv7(), // no membership
  pAdmin: uuidv7(), // platform admin, no membership
  r1: uuidv7(), // owner of R
  r2: uuidv7(), // viewer in R
  c1: uuidv7(), // owner of C
  c2: uuidv7(), // owner of C
  d1: uuidv7(), // owner of D
  d2: uuidv7(), // owner of D
  m1: uuidv7(), // owner of M
  m2: uuidv7(), // owner of M
  sx: uuidv7(), // viewer in S1, owner of S2
};
const mem: Record<string, string> = {};

async function addMembership(
  key: string,
  organizationId: string,
  userId: string,
  role: string,
  status = 'active',
) {
  mem[key] = uuidv7();
  await sql`
    INSERT INTO scanflow.memberships (id, organization_id, user_id, role, status)
    VALUES (${mem[key]}, ${organizationId}, ${userId}, ${role}, ${status})
  `.execute(su);
}

async function activeOwners(organizationId: string): Promise<string[]> {
  return (
    await rows(
      su,
      sql<{ user_id: string }>`
        SELECT user_id FROM scanflow.memberships
        WHERE organization_id = ${organizationId} AND role = 'owner' AND status = 'active'
        ORDER BY user_id
      `,
    )
  ).map((row) => row.user_id);
}

describe('identity core (as scanflow_app)', () => {
  beforeAll(async () => {
    for (const [name, id] of Object.entries(user)) {
      await sql`
        INSERT INTO scanflow.users (id, email, password_hash, full_name, is_platform_admin)
        VALUES (${id}, ${`${name.toLowerCase()}@example.test`}, ${FIXTURE_PASSWORD_HASH},
                ${`User ${name}`}, ${name === 'pAdmin'})
      `.execute(su);
    }
    for (const [name, id] of Object.entries(org)) {
      await sql`
        INSERT INTO scanflow.organizations (id, name, slug)
        VALUES (${id}, ${`Organization ${name}`}, ${`org-${name.toLowerCase()}`})
      `.execute(su);
      await sql`INSERT INTO scanflow.organization_settings (organization_id, settings)
                 VALUES (${id}, ${JSON.stringify({ secret: `settings of ${name}` })})`.execute(su);
    }
    await addMembership('uA', org.A, user.uA, 'owner');
    await addMembership('mA', org.A, user.mA, 'inventory_manager');
    await addMembership('vA', org.A, user.vA, 'viewer');
    await addMembership('uAB@A', org.A, user.uAB, 'inventory_manager');
    await addMembership('uB', org.B, user.uB, 'owner');
    await addMembership('wB', org.B, user.wB, 'warehouse_staff');
    await addMembership('sB', org.B, user.sB, 'owner', 'suspended');
    await addMembership('uAB@B', org.B, user.uAB, 'viewer');
    await addMembership('r1', org.R, user.r1, 'owner');
    await addMembership('r2', org.R, user.r2, 'viewer');
    await addMembership('c1', org.C, user.c1, 'owner');
    await addMembership('c2', org.C, user.c2, 'owner');
    await addMembership('d1', org.D, user.d1, 'owner');
    await addMembership('d2', org.D, user.d2, 'owner');
    await addMembership('m1', org.M, user.m1, 'owner');
    await addMembership('m2', org.M, user.m2, 'owner');
    await addMembership('sx@S1', org.S1, user.sx, 'viewer');
    await addMembership('sx@S2', org.S2, user.sx, 'owner');
  });

  const visible = (trx: Kysely<unknown>) =>
    Promise.all([
      rows(trx, sql<{ id: string }>`SELECT id FROM scanflow.users`),
      rows(trx, sql<{ id: string }>`SELECT id FROM scanflow.organizations`),
      rows(trx, sql<{ id: string }>`SELECT id FROM scanflow.memberships`),
    ]).then(([users, organizations, memberships]) => ({
      users: ids(users),
      organizations: ids(organizations),
      memberships: ids(memberships),
    }));
  const sorted = (...values: (string | undefined)[]) => values.map((v) => v!).sort();
  const membersOfA = () => sorted(mem.uA, mem.mA, mem.vA, mem['uAB@A']);

  describe('tenant isolation', () => {
    it('tenant A sees only A: memberships, organization and member profiles', async () => {
      const seen = await asApp({ user: user.uA, org: org.A }, visible);
      expect(seen.memberships).toEqual(membersOfA());
      expect(seen.organizations).toEqual([org.A]);
      expect(seen.users).toEqual(sorted(user.uA, user.mA, user.vA, user.uAB));
    });

    it("tenant A cannot update or delete tenant B's records (0 rows affected, nothing changed)", async () => {
      await asApp({ user: user.uA, org: org.A }, async (trx) => {
        expect(
          await affected(
            trx,
            sql`UPDATE scanflow.memberships SET role = 'viewer' WHERE organization_id = ${org.B}`,
          ),
        ).toBe(0);
        expect(
          await affected(
            trx,
            sql`DELETE FROM scanflow.memberships WHERE organization_id = ${org.B}`,
          ),
        ).toBe(0);
        expect(
          await affected(
            trx,
            sql`UPDATE scanflow.organizations SET name = 'taken over' WHERE id = ${org.B}`,
          ),
        ).toBe(0);
        expect(
          await affected(
            trx,
            sql`UPDATE scanflow.users SET full_name = 'taken over' WHERE id = ${user.uB}`,
          ),
        ).toBe(0);
      });
      const [b] = await rows(
        su,
        sql<{ name: string; members: number; owner_name: string }>`
          SELECT o.name,
                 (SELECT count(*)::int FROM scanflow.memberships WHERE organization_id = o.id) AS members,
                 (SELECT full_name FROM scanflow.users WHERE id = ${user.uB}) AS owner_name
          FROM scanflow.organizations o WHERE o.id = ${org.B}
        `,
      );
      expect(b).toEqual({ name: 'Organization B', members: 4, owner_name: 'User uB' });
    });

    it('inserts are not granted at all, so a forged organization_id cannot be written', async () => {
      const attempts = [
        sql`INSERT INTO scanflow.memberships (id, organization_id, user_id, role)
            VALUES (${uuidv7()}, ${org.B}, ${user.uX}, 'owner')`,
        sql`INSERT INTO scanflow.memberships (id, organization_id, user_id, role)
            VALUES (${uuidv7()}, ${org.A}, ${user.uX}, 'viewer')`,
        sql`INSERT INTO scanflow.organizations (id, name, slug)
            VALUES (${uuidv7()}, 'Forged', 'forged-org')`,
        sql`INSERT INTO scanflow.users (id, email, password_hash, full_name)
            VALUES (${uuidv7()}, 'forged@example.test', ${FIXTURE_PASSWORD_HASH}, 'Forged')`,
      ];
      for (const attempt of attempts) {
        await expect(
          asApp({ user: user.uA, org: org.A }, (trx) => attempt.execute(trx)),
        ).rejects.toMatchObject({ code: '42501' });
      }
    });

    it('organization_id and user_id of a membership can never change', async () => {
      for (const column of ['organization_id', 'user_id']) {
        const target = column === 'organization_id' ? org.B : user.uX;
        await expect(
          asApp({ user: user.uA, org: org.A }, (trx) =>
            sql`UPDATE scanflow.memberships SET ${sql.id(column)} = ${target} WHERE id = ${mem.vA}`.execute(
              trx,
            ),
          ),
        ).rejects.toMatchObject({ code: '42501' });
        // Roles that bypass RLS (here the superuser, later SECURITY DEFINER functions) still fire the
        // trigger for ordinary UPDATEs. It cannot stop a superuser or the table owner from disabling it.
        await expect(
          sql`UPDATE scanflow.memberships SET ${sql.id(column)} = ${target} WHERE id = ${mem.vA}`.execute(
            su,
          ),
        ).rejects.toMatchObject({ code: '23000', message: expect.stringContaining(column) });
      }
    });
  });

  describe('user-scoped visibility', () => {
    it('without an organization context a user sees only own profile, own memberships and own active organizations', async () => {
      const seen = await asApp({ user: user.uAB }, visible);
      expect(seen.users).toEqual([user.uAB]);
      expect(seen.memberships).toEqual(sorted(mem['uAB@A'], mem['uAB@B']));
      expect(seen.organizations).toEqual(sorted(org.A, org.B));
    });

    it("seeing an own membership in B exposes none of B's tenant data while working in A", async () => {
      const seen = await asApp({ user: user.uAB, org: org.A }, visible);
      // All of A, plus only the user's own membership row in B (for switching).
      expect(seen.memberships).toEqual(sorted(...membersOfA(), mem['uAB@B']));
      // No member of B is visible (uB, wB, sB), only A's members.
      expect(seen.users).toEqual(sorted(user.uA, user.mA, user.vA, user.uAB));
      expect(seen.users).not.toContain(user.uB);
      // B's organization row is listed (active membership: name for switching) but not writable.
      expect(seen.organizations).toEqual(sorted(org.A, org.B));
      await asApp({ user: user.uAB, org: org.A }, async (trx) => {
        expect(
          await affected(
            trx,
            sql`UPDATE scanflow.organizations SET name = 'x' WHERE id = ${org.B}`,
          ),
        ).toBe(0);
      });
    });

    it('a suspended membership establishes no access', async () => {
      const seen = await asApp({ user: user.sB }, visible);
      expect(seen.organizations).toEqual([]);
      expect(seen.memberships).toEqual([mem.sB]);
      expect(seen.users).toEqual([user.sB]);
      // A suspended owner cannot act as owner even if an organization context were set.
      await asApp({ user: user.sB, org: org.B }, async (trx) => {
        expect(
          await affected(
            trx,
            sql`UPDATE scanflow.organizations SET name = 'x' WHERE id = ${org.B}`,
          ),
        ).toBe(0);
        expect(
          await affected(
            trx,
            sql`UPDATE scanflow.memberships SET role = 'viewer' WHERE id = ${mem.wB}`,
          ),
        ).toBe(0);
      });
    });

    it('a platform admin without membership gets no tenant data', async () => {
      const seen = await asApp({ user: user.pAdmin }, visible);
      expect(seen).toEqual({ users: [user.pAdmin], organizations: [], memberships: [] });
      await asApp({ user: user.pAdmin, org: org.A }, async (trx) => {
        expect(
          await affected(
            trx,
            sql`UPDATE scanflow.organizations SET name = 'x' WHERE id = ${org.A}`,
          ),
        ).toBe(0);
      });
    });

    it('users can edit only their own name and locale; secrets and flags are not readable or writable', async () => {
      await asApp({ user: user.vA, org: org.A }, async (trx) => {
        expect(
          await affected(
            trx,
            sql`UPDATE scanflow.users SET full_name = 'Renamed', locale = 'ar' WHERE id = ${user.vA}`,
          ),
        ).toBe(1);
        expect(
          await affected(trx, sql`UPDATE scanflow.users SET full_name = 'x' WHERE id = ${user.uA}`),
        ).toBe(0);
        throw new Error('rollback');
      }).catch((error: Error) => expect(error.message).toBe('rollback'));
      for (const statement of [
        sql`SELECT password_hash FROM scanflow.users`,
        sql`SELECT failed_login_count, locked_until FROM scanflow.users`,
        sql`SELECT * FROM scanflow.users`,
        sql`UPDATE scanflow.users SET email = 'new@example.test' WHERE id = ${user.vA}`,
        sql`UPDATE scanflow.users SET is_platform_admin = true WHERE id = ${user.vA}`,
        sql`UPDATE scanflow.users SET password_hash = ${FIXTURE_PASSWORD_HASH} WHERE id = ${user.vA}`,
        sql`UPDATE scanflow.organizations SET plan = 'enterprise' WHERE id = ${org.A}`,
        sql`SELECT plan FROM scanflow.organizations`,
        sql`SELECT * FROM scanflow.organizations`,
        sql`INSERT INTO scanflow.organization_settings (organization_id) VALUES (${org.A})`,
        sql`DELETE FROM scanflow.organization_settings WHERE organization_id = ${org.A}`,
        sql`DELETE FROM scanflow.organizations WHERE id = ${org.A}`,
        sql`DELETE FROM scanflow.users WHERE id = ${user.vA}`,
      ]) {
        await expect(
          asApp({ user: user.uA, org: org.A }, (trx) => statement.execute(trx)),
        ).rejects.toMatchObject({ code: '42501' });
      }
    });
  });

  describe('profile privacy', () => {
    type Profile = { id: string; full_name: string; locale: string };
    const profiles = (trx: Kysely<unknown>) =>
      rows(trx, sql<Profile>`SELECT id, full_name, locale FROM scanflow.users ORDER BY id`);

    it('an active member sees the display profile of the other active members', async () => {
      const seen = await asApp({ user: user.wB, org: org.B }, profiles);
      expect(seen).toEqual(
        [user.uB, user.wB, user.uAB]
          .sort()
          .map((id) => ({ id, full_name: expect.stringMatching(/^User /), locale: 'en' })),
      );
    });

    it("a suspended member's profile is not visible to the other members", async () => {
      for (const actor of [user.uB, user.wB, user.uAB]) {
        const seen = await asApp({ user: actor, org: org.B }, profiles);
        expect(seen.map((profile) => profile.id)).not.toContain(user.sB);
      }
      // The suspended membership row itself stays visible to the organization (status shown).
      const memberships = await asApp({ user: user.uB, org: org.B }, (trx) =>
        rows(trx, sql<{ id: string }>`SELECT id FROM scanflow.memberships`),
      );
      expect(ids(memberships)).toContain(mem.sB);
    });

    it('a user can read their own profile with or without an organization context', async () => {
      for (const ctx of [{ user: user.uX }, { user: user.sB }, { user: user.uA, org: org.A }]) {
        const own = await asApp(ctx, (trx) =>
          rows(
            trx,
            sql<Profile>`SELECT id, full_name, locale FROM scanflow.users WHERE id = ${ctx.user}`,
          ),
        );
        expect(own).toEqual([{ id: ctx.user, full_name: expect.any(String), locale: 'en' }]);
      }
    });

    it('email, platform-admin flag, last login, password and lockout fields are denied, also for the own row and in filters', async () => {
      for (const column of [
        'email',
        'is_platform_admin',
        'last_login_at',
        'password_hash',
        'failed_login_count',
        'locked_until',
        'created_at',
        'updated_at',
      ]) {
        for (const statement of [
          sql`SELECT ${sql.id(column)} FROM scanflow.users WHERE id = ${user.uA}`,
          sql`SELECT id FROM scanflow.users WHERE ${sql.id(column)} IS NOT NULL`,
          sql`SELECT id FROM scanflow.users ORDER BY ${sql.id(column)}`,
        ]) {
          await expect(
            asApp({ user: user.uA, org: org.A }, (trx) => statement.execute(trx)),
          ).rejects.toMatchObject({ code: '42501' });
        }
      }
      for (const statement of [
        sql`SELECT u FROM scanflow.users u`,
        sql`SELECT to_jsonb(u) FROM scanflow.users u`,
        sql`SELECT count(*) FROM scanflow.users WHERE lower(email) = 'ua@example.test'`,
      ]) {
        await expect(
          asApp({ user: user.uA, org: org.A }, (trx) => statement.execute(trx)),
        ).rejects.toMatchObject({ code: '42501' });
      }
    });

    it('no view or function in the schema exposes sensitive user fields', async () => {
      const [paths] = await rows(
        su,
        sql<{ views: number; functions: number; definer: number }>`
          SELECT (SELECT count(*)::int FROM pg_views WHERE schemaname = 'scanflow') AS views,
                 (SELECT count(*)::int FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
                   WHERE n.nspname = 'scanflow'
                     AND p.prosrc ~* '(email|is_platform_admin|last_login_at|password_hash|failed_login_count|locked_until)')
                   AS functions,
                 (SELECT count(*)::int FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
                   WHERE n.nspname = 'scanflow' AND p.prosecdef) AS definer
        `,
      );
      expect(paths).toEqual({ views: 0, functions: 0, definer: 0 });
    });
  });

  describe('fail-closed context', () => {
    it('with only a user context, owner-only writes in the organization affect nothing', async () => {
      await asApp({ user: user.uA }, async (trx) => {
        expect(
          await affected(
            trx,
            sql`UPDATE scanflow.organizations SET name = 'x' WHERE id = ${org.A}`,
          ),
        ).toBe(0);
        expect(
          await affected(
            trx,
            sql`UPDATE scanflow.memberships SET role = 'auditor' WHERE id = ${mem.vA}`,
          ),
        ).toBe(0);
        expect(
          await affected(trx, sql`DELETE FROM scanflow.memberships WHERE id = ${mem.vA}`),
        ).toBe(0);
        const seen = await visible(trx);
        expect(seen.memberships).toEqual([mem.uA]);
        expect(seen.users).toEqual([user.uA]);
      });
    });

    it('with no context at all, nothing is visible or writable', async () => {
      await asApp({}, async (trx) => {
        expect(await visible(trx)).toEqual({ users: [], organizations: [], memberships: [] });
        expect(await affected(trx, sql`UPDATE scanflow.organizations SET name = 'x'`)).toBe(0);
        expect(await affected(trx, sql`UPDATE scanflow.memberships SET role = 'viewer'`)).toBe(0);
        expect(await affected(trx, sql`UPDATE scanflow.users SET full_name = 'x'`)).toBe(0);
        expect(await affected(trx, sql`DELETE FROM scanflow.memberships`)).toBe(0);
      });
    });

    it('an organization context without a user context exposes nothing', async () => {
      const seen = await asApp({ org: org.A }, visible);
      expect(seen).toEqual({ users: [], organizations: [], memberships: [] });
    });
  });

  describe('owner-only operations', () => {
    for (const actor of ['vA', 'mA', 'uAB'] as const) {
      it(`${actor} (not an owner) cannot change the organization or memberships`, async () => {
        await asApp({ user: user[actor], org: org.A }, async (trx) => {
          expect(
            await affected(
              trx,
              sql`UPDATE scanflow.organizations SET name = 'x' WHERE id = ${org.A}`,
            ),
          ).toBe(0);
          expect(
            await affected(
              trx,
              sql`UPDATE scanflow.memberships SET role = 'owner' WHERE user_id = ${user[actor]}`,
            ),
          ).toBe(0);
          expect(
            await affected(
              trx,
              sql`UPDATE scanflow.memberships SET status = 'suspended' WHERE id = ${mem.uA}`,
            ),
          ).toBe(0);
          expect(
            await affected(
              trx,
              sql`DELETE FROM scanflow.memberships WHERE organization_id = ${org.A}`,
            ),
          ).toBe(0);
        });
      });
    }

    it('the active owner can update the organization and memberships of A', async () => {
      await asApp({ user: user.uA, org: org.A }, async (trx) => {
        expect(
          await affected(
            trx,
            sql`UPDATE scanflow.organizations SET name = 'Organization A (renamed)' WHERE id = ${org.A}`,
          ),
        ).toBe(1);
        expect(
          await affected(
            trx,
            sql`UPDATE scanflow.memberships SET role = 'auditor' WHERE id = ${mem.vA}`,
          ),
        ).toBe(1);
        throw new Error('rollback');
      }).catch((error: Error) => expect(error.message).toBe('rollback'));
    });
  });

  describe('constraints and keys', () => {
    it('rejects cross-tenant references through the composite (organization_id, id) key', async () => {
      const rollback = new Error('rollback');
      await expect(
        su.transaction().execute(async (trx) => {
          await sql`
            CREATE TABLE scanflow.tenant_reference_probe (
              organization_id uuid NOT NULL,
              membership_id uuid NOT NULL,
              FOREIGN KEY (organization_id, membership_id)
                REFERENCES scanflow.memberships (organization_id, id)
            )
          `.execute(trx);
          await sql`INSERT INTO scanflow.tenant_reference_probe VALUES (${org.A}, ${mem.vA})`.execute(
            trx,
          );
          await sql`SAVEPOINT cross_tenant`.execute(trx);
          await expect(
            sql`INSERT INTO scanflow.tenant_reference_probe VALUES (${org.A}, ${mem.uB})`.execute(
              trx,
            ),
          ).rejects.toMatchObject({ code: '23503' });
          await sql`ROLLBACK TO SAVEPOINT cross_tenant`.execute(trx);
          throw rollback;
        }),
      ).rejects.toBe(rollback);
    });

    it('enforces unique emails (case-insensitive), slugs and memberships', async () => {
      for (const statement of [
        sql`INSERT INTO scanflow.users (id, email, password_hash, full_name)
            VALUES (${uuidv7()}, 'UA@Example.Test', ${FIXTURE_PASSWORD_HASH}, 'Duplicate')`,
        sql`INSERT INTO scanflow.organizations (id, name, slug) VALUES (${uuidv7()}, 'Dup', 'org-a')`,
        sql`INSERT INTO scanflow.memberships (id, organization_id, user_id, role)
            VALUES (${uuidv7()}, ${org.A}, ${user.vA}, 'auditor')`,
      ]) {
        await expect(statement.execute(su)).rejects.toMatchObject({ code: '23505' });
      }
    });

    it('rejects invalid values', async () => {
      const v4 = '2f1c5a0e-8b7d-4c3e-9f6a-1b2c3d4e5f60';
      const cases: [RawBuilder<unknown>, string][] = [
        [
          sql`INSERT INTO scanflow.users (id, email, password_hash, full_name) VALUES (${uuidv7()}, 'p@example.test', 'plaintext-password', 'P')`,
          '23514',
        ],
        [
          sql`INSERT INTO scanflow.users (id, email, password_hash, full_name) VALUES (${v4}, 'v4@example.test', ${FIXTURE_PASSWORD_HASH}, 'V4')`,
          '23514',
        ],
        [
          sql`INSERT INTO scanflow.users (id, email, password_hash, full_name) VALUES (${uuidv7()}, 'not-an-email', ${FIXTURE_PASSWORD_HASH}, 'E')`,
          '23514',
        ],
        [sql`UPDATE scanflow.users SET locale = 'fr' WHERE id = ${user.uX}`, '23514'],
        [sql`UPDATE scanflow.memberships SET role = 'admin' WHERE id = ${mem.vA}`, '23514'],
        [sql`UPDATE scanflow.memberships SET status = 'pending' WHERE id = ${mem.vA}`, '23514'],
        [sql`UPDATE scanflow.memberships SET branch_scope = '{}' WHERE id = ${mem.vA}`, '23514'],
        [sql`UPDATE scanflow.organizations SET slug = 'Bad Slug' WHERE id = ${org.R}`, '23514'],
        [sql`UPDATE scanflow.organizations SET currency = 'usd' WHERE id = ${org.R}`, '23514'],
        [
          sql`UPDATE scanflow.organization_settings SET settings = '[]' WHERE organization_id = ${org.R}`,
          '23514',
        ],
        [
          sql`UPDATE scanflow.organizations SET timezone = 'Mars/Olympus' WHERE id = ${org.R}`,
          '22023',
        ],
      ];
      for (const [statement, code] of cases) {
        await expect(statement.execute(su)).rejects.toMatchObject({ code });
      }
    });
  });

  describe('organization settings visibility', () => {
    type Settings = { organization_id: string; settings: { secret?: string } };
    const readSettings = (trx: Kysely<unknown>) =>
      rows(
        trx,
        sql<Settings>`SELECT organization_id, settings FROM scanflow.organization_settings`,
      );
    const writeSettings = (trx: Kysely<unknown>, organizationId: string) =>
      affected(
        trx,
        sql`UPDATE scanflow.organization_settings SET settings = '{"changed":true}'
            WHERE organization_id = ${organizationId}`,
      );

    it('an active viewer can read the organization metadata needed for the switcher', async () => {
      const [a] = await asApp({ user: user.vA, org: org.A }, (trx) =>
        rows(
          trx,
          sql<Record<string, string>>`
            SELECT id, name, slug, industry_code, default_locale, currency, timezone
            FROM scanflow.organizations WHERE id = ${org.A}
          `,
        ),
      );
      expect(a).toMatchObject({ id: org.A, name: 'Organization A', slug: 'org-a' });
    });

    it('that viewer cannot read settings through any table or column', async () => {
      await asApp({ user: user.vA, org: org.A }, async (trx) => {
        expect(await readSettings(trx)).toEqual([]);
        expect(await writeSettings(trx, org.A)).toBe(0);
      });
      for (const statement of [
        sql`SELECT settings FROM scanflow.organizations`, // the column no longer exists there
        sql`SELECT plan FROM scanflow.organizations`,
      ]) {
        await expect(
          asApp({ user: user.vA, org: org.A }, (trx) => statement.execute(trx)),
        ).rejects.toMatchObject({ code: expect.stringMatching(/^(42501|42703)$/) });
      }
    });

    it('an active owner can read and update the settings of the active organization', async () => {
      await asApp({ user: user.uA, org: org.A }, async (trx) => {
        expect(await readSettings(trx)).toEqual([
          { organization_id: org.A, settings: { secret: 'settings of A' } },
        ]);
        expect(await writeSettings(trx, org.A)).toBe(1);
        expect(await readSettings(trx)).toEqual([
          { organization_id: org.A, settings: { changed: true } },
        ]);
        throw new Error('rollback');
      }).catch((error: Error) => expect(error.message).toBe('rollback'));
    });

    it('an owner without an organization context reads and writes no settings', async () => {
      await asApp({ user: user.uA }, async (trx) => {
        expect(await readSettings(trx)).toEqual([]);
        expect(await writeSettings(trx, org.A)).toBe(0);
      });
    });

    it('a suspended owner can neither read nor update settings', async () => {
      await asApp({ user: user.sB, org: org.B }, async (trx) => {
        expect(await readSettings(trx)).toEqual([]);
        expect(await writeSettings(trx, org.B)).toBe(0);
      });
    });

    it("an owner of S2 acting in S1 cannot read or update S2's settings", async () => {
      await asApp({ user: user.sx, org: org.S1 }, async (trx) => {
        expect(await readSettings(trx)).toEqual([]);
        expect(await writeSettings(trx, org.S2)).toBe(0);
        expect(await writeSettings(trx, org.S1)).toBe(0);
      });
      // Positive control: the same user in S2's context is its owner.
      const own = await asApp({ user: user.sx, org: org.S2 }, readSettings);
      expect(own).toEqual([{ organization_id: org.S2, settings: { secret: 'settings of S2' } }]);
    });

    it("a member of B working in A never sees B's settings", async () => {
      expect(await asApp({ user: user.uAB, org: org.A }, readSettings)).toEqual([]);
      expect(await asApp({ user: user.uAB, org: org.B }, readSettings)).toEqual([]);
    });

    it('settings are not reachable through any other function or view', async () => {
      const [paths] = await rows(
        su,
        sql<{ views: number; functions_reading_settings: number }>`
          SELECT (SELECT count(*)::int FROM pg_views WHERE schemaname = 'scanflow') AS views,
                 (SELECT count(*)::int FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
                   WHERE n.nspname = 'scanflow' AND p.prosrc ILIKE '%organization_settings%')
                   AS functions_reading_settings
        `,
      );
      expect(paths).toEqual({ views: 0, functions_reading_settings: 0 });
    });
  });

  describe('last-owner invariant', () => {
    it('rejects removing, demoting or suspending the last active owner', async () => {
      for (const statement of [
        sql`DELETE FROM scanflow.memberships WHERE id = ${mem.uA}`,
        sql`UPDATE scanflow.memberships SET role = 'viewer' WHERE id = ${mem.uA}`,
        sql`UPDATE scanflow.memberships SET status = 'suspended' WHERE id = ${mem.uA}`,
      ]) {
        await expect(
          asApp({ user: user.uA, org: org.A }, (trx) => statement.execute(trx)),
        ).rejects.toMatchObject({
          code: '23514',
          message: expect.stringContaining('must keep at least one active owner'),
        });
      }
      expect(await activeOwners(org.A)).toEqual([user.uA]);
      // The invariant does not depend on RLS: ordinary DML by a role that bypasses RLS (here the
      // superuser) fires the trigger too. Disabling triggers or TRUNCATE (owner/superuser only) would not.
      await expect(
        sql`DELETE FROM scanflow.memberships WHERE id = ${mem.uA}`.execute(su),
      ).rejects.toMatchObject({ code: '23514' });
    });

    it('a suspended owner does not count as an owner', async () => {
      // B has uB (active owner) and sB (suspended owner): uB is still the last ACTIVE owner.
      await expect(
        asApp({ user: user.uB, org: org.B }, (trx) =>
          sql`UPDATE scanflow.memberships SET role = 'viewer' WHERE id = ${mem.uB}`.execute(trx),
        ),
      ).rejects.toMatchObject({ code: '23514' });
    });

    it('allows replacing the owner: promote another member first, then step down', async () => {
      await asApp({ user: user.r1, org: org.R }, async (trx) => {
        expect(
          await affected(
            trx,
            sql`UPDATE scanflow.memberships SET role = 'owner' WHERE id = ${mem.r2}`,
          ),
        ).toBe(1);
      });
      await asApp({ user: user.r1, org: org.R }, async (trx) => {
        expect(
          await affected(
            trx,
            sql`UPDATE scanflow.memberships SET role = 'viewer' WHERE id = ${mem.r1}`,
          ),
        ).toBe(1);
      });
      expect(await activeOwners(org.R)).toEqual([user.r2]);
    });

    it('rejects a single statement that would demote every owner at once', async () => {
      await expect(
        sql`UPDATE scanflow.memberships SET role = 'viewer' WHERE organization_id = ${org.M}`.execute(
          su,
        ),
      ).rejects.toMatchObject({ code: '23514' });
      expect(await activeOwners(org.M)).toEqual(sorted(user.m1, user.m2));
    });

    for (const isolation of ['read committed', 'repeatable read'] as const) {
      it(`keeps an owner when two owners step down concurrently (${isolation})`, async () => {
        const organizationId = isolation === 'read committed' ? org.C : org.D;
        const [first, second] = isolation === 'read committed' ? ['c1', 'c2'] : ['d1', 'd2'];
        const db1 = conns.connect(appUrl, 'scanflow-dbtest-t1');
        const db2 = conns.connect(appUrl, 'scanflow-dbtest-t2');

        let releaseFirst!: () => void;
        const firstMayCommit = new Promise<void>((resolve) => (releaseFirst = resolve));
        let firstUpdated!: () => void;
        const firstHasUpdated = new Promise<void>((resolve) => (firstUpdated = resolve));

        const t1 = db1
          .transaction()
          .setIsolationLevel(isolation)
          .execute(async (trx) => {
            await sql`SELECT set_config('app.user_id', ${user[first as 'c1']}, true), set_config('app.org_id', ${organizationId}, true)`.execute(
              trx,
            );
            await sql`UPDATE scanflow.memberships SET role = 'viewer' WHERE id = ${mem[first]!}`.execute(
              trx,
            );
            firstUpdated();
            await firstMayCommit;
          });
        await firstHasUpdated;

        let secondSettled = false;
        const t2 = db2
          .transaction()
          .setIsolationLevel(isolation)
          .execute(async (trx) => {
            await sql`SELECT set_config('app.user_id', ${user[second as 'c2']}, true), set_config('app.org_id', ${organizationId}, true)`.execute(
              trx,
            );
            await sql`UPDATE scanflow.memberships SET role = 'viewer' WHERE id = ${mem[second]!}`.execute(
              trx,
            );
          })
          .finally(() => {
            secondSettled = true;
          });

        // The second transaction must be blocked by the first, not racing past it.
        await new Promise((resolve) => setTimeout(resolve, 500));
        expect(secondSettled).toBe(false);
        const [waiting] = await rows(
          su,
          sql<{ n: number }>`
            SELECT count(*)::int AS n FROM pg_stat_activity
            WHERE application_name = 'scanflow-dbtest-t2' AND wait_event_type = 'Lock'
          `,
        );
        expect(waiting?.n).toBe(1);

        releaseFirst();
        await t1;
        const outcome = await t2.then(
          () => 'committed',
          (error: { code?: string }) => error.code,
        );
        // READ COMMITTED: the trigger re-reads the committed state and refuses (23514).
        // REPEATABLE READ: the stale snapshot is detected as a serialization failure (40001).
        expect(outcome).toBe(isolation === 'read committed' ? '23514' : '40001');
        expect(await activeOwners(organizationId)).toEqual([user[second as 'c2']]);
      });
    }
  });
});

describe('structure after 002', () => {
  it('every table except schema_migrations has ENABLE + FORCE RLS, policies only for scanflow_app, and is owned by scanflow_owner', async () => {
    const tables = await rows(
      su,
      sql<{
        name: string;
        owner: string;
        rls: boolean;
        forced: boolean;
        policies: number;
        policy_roles: string[] | null;
      }>`
        SELECT c.relname AS name, pg_get_userbyid(c.relowner) AS owner,
               c.relrowsecurity AS rls, c.relforcerowsecurity AS forced,
               (SELECT count(*)::int FROM pg_policies p
                 WHERE p.schemaname = 'scanflow' AND p.tablename = c.relname) AS policies,
               (SELECT array_agg(DISTINCT r::text ORDER BY r::text) FROM pg_policies p, unnest(p.roles) r
                 WHERE p.schemaname = 'scanflow' AND p.tablename = c.relname) AS policy_roles
        FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'scanflow' AND c.relkind IN ('r', 'p') AND c.relname <> 'schema_migrations'
        ORDER BY 1
      `,
    );
    expect(tables.map((table) => table.name)).toEqual([
      'memberships',
      'organization_settings',
      'organizations',
      'users',
    ]);
    for (const table of tables) {
      expect(table).toMatchObject({
        owner: ROLE_OWNER,
        rls: true,
        forced: true,
        policy_roles: [ROLE_APP],
      });
      expect(table.policies).toBeGreaterThan(0);
    }
  });

  it('scanflow_app can read only id, full_name and locale of users, and nothing of plan', async () => {
    const denied = await rows(
      su,
      sql<{ col: string; select: boolean; update: boolean }>`
        SELECT t.tbl || '.' || t.col AS col,
               has_column_privilege('scanflow_app', 'scanflow.' || t.tbl, t.col, 'SELECT') AS select,
               has_column_privilege('scanflow_app', 'scanflow.' || t.tbl, t.col, 'UPDATE') AS update
        FROM (VALUES ('users', 'password_hash'), ('users', 'failed_login_count'),
                     ('users', 'locked_until'), ('users', 'email'), ('users', 'is_platform_admin'),
                     ('users', 'last_login_at'), ('users', 'created_at'), ('users', 'updated_at'),
                     ('organizations', 'plan')) AS t(tbl, col)
        ORDER BY 1
      `,
    );
    expect(denied.every((row) => !row.select && !row.update)).toBe(true);
    expect(denied).toHaveLength(9);
    const [readable] = await rows(
      su,
      sql<{ columns: string[] }>`SELECT array_agg(a.attname::text ORDER BY a.attnum) AS columns
                                 FROM pg_attribute a
                                 WHERE a.attrelid = 'scanflow.users'::regclass AND a.attnum > 0
                                   AND NOT a.attisdropped
                                   AND has_column_privilege('scanflow_app', a.attrelid, a.attnum, 'SELECT')`,
    );
    expect(readable!.columns).toEqual(['id', 'full_name', 'locale']);
  });

  it('scanflow_app owns nothing, cannot bypass RLS and has no INSERT or TRUNCATE anywhere', async () => {
    const [state] = await rows(
      su,
      sql<{
        super: boolean;
        bypass: boolean;
        owned: number;
        inserts: number;
        truncates: number;
        deletes: string[];
      }>`
        SELECT r.rolsuper AS super, r.rolbypassrls AS bypass,
               ((SELECT count(*) FROM pg_class WHERE relowner = r.oid)
                + (SELECT count(*) FROM pg_proc WHERE proowner = r.oid)
                + (SELECT count(*) FROM pg_namespace WHERE nspowner = r.oid)
                + (SELECT count(*) FROM pg_type WHERE typowner = r.oid))::int AS owned,
               (SELECT count(*)::int FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
                 WHERE n.nspname = 'scanflow' AND c.relkind = 'r'
                   AND has_table_privilege(r.oid, c.oid, 'INSERT')) AS inserts,
               (SELECT count(*)::int FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
                 WHERE n.nspname = 'scanflow' AND c.relkind = 'r'
                   AND has_table_privilege(r.oid, c.oid, 'TRUNCATE')) AS truncates,
               (SELECT array_agg(c.relname::text ORDER BY c.relname) FROM pg_class c
                 JOIN pg_namespace n ON n.oid = c.relnamespace
                 WHERE n.nspname = 'scanflow' AND c.relkind = 'r'
                   AND has_table_privilege(r.oid, c.oid, 'DELETE')) AS deletes
        FROM pg_roles r WHERE r.rolname = 'scanflow_app'
      `,
    );
    expect(state).toEqual({
      super: false,
      bypass: false,
      owned: 0,
      inserts: 0,
      truncates: 0,
      deletes: ['memberships'],
    });
    await expect(
      asApp({ user: user.uA, org: org.A }, (trx) =>
        sql`ALTER TABLE scanflow.memberships DISABLE ROW LEVEL SECURITY`.execute(trx),
      ),
    ).rejects.toMatchObject({ code: '42501' });
  });
});
