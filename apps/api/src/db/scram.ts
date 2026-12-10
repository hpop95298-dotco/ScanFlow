import { createHash, createHmac, pbkdf2Sync, randomBytes } from 'node:crypto';

/** Matches PostgreSQL's default `scram_iterations` (PostgreSQL 16). */
const SCRAM_ITERATIONS = 4096;

/** Printable ASCII only: SASLprep is the identity on it, so client and server always agree. */
const PASSWORD_PATTERN = /^[\x21-\x7e]{16,128}$/;

export const VERIFIER_PATTERN =
  /^SCRAM-SHA-256\$\d+:[A-Za-z0-9+/]+={0,2}\$[A-Za-z0-9+/]+={0,2}:[A-Za-z0-9+/]+={0,2}$/;

export function assertAcceptablePassword(name: string, password: string): void {
  if (!PASSWORD_PATTERN.test(password)) {
    throw new Error(`${name} must be 16-128 printable ASCII characters without spaces.`);
  }
}

/**
 * Builds a SCRAM-SHA-256 verifier (RFC 5802 / RFC 7677, PostgreSQL format) on the client, the
 * same way `psql \password` does. `ALTER ROLE ... PASSWORD '<verifier>'` stores it as-is, so the
 * plaintext password is never sent to the server and cannot appear in server logs.
 */
export function scramSha256Verifier(
  password: string,
  salt: Buffer = randomBytes(16),
  iterations: number = SCRAM_ITERATIONS,
): string {
  const saltedPassword = pbkdf2Sync(password, salt, iterations, 32, 'sha256');
  const clientKey = createHmac('sha256', saltedPassword).update('Client Key').digest();
  const storedKey = createHash('sha256').update(clientKey).digest();
  const serverKey = createHmac('sha256', saltedPassword).update('Server Key').digest();
  return `SCRAM-SHA-256$${iterations}:${salt.toString('base64')}$${storedKey.toString('base64')}:${serverKey.toString('base64')}`;
}
