/**
 * Database role and schema names (docs/ARCHITECTURE_PLAN.md §13.2). These are fixed identifiers,
 * not configuration: SQL embeds them directly, so they must never come from input.
 */
export const ROLE_BOOTSTRAP = 'scanflow_bootstrap';
export const ROLE_OWNER = 'scanflow_owner';
export const ROLE_AUTH_FN = 'scanflow_auth_fn';
export const ROLE_APP = 'scanflow_app';

/** Application schema. Every ScanFlow object lives here; `public` is locked down and unused. */
export const APP_SCHEMA = 'scanflow';

/** Database names the scripts may provision or migrate (lowercase identifiers only). */
export const DATABASE_NAME_PATTERN = /^[a-z][a-z0-9_]{0,62}$/;
