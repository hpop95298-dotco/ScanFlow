import { livenessSchema, readinessSchema, type Liveness, type Readiness } from '@scanflow/shared';

export class ApiUnreachableError extends Error {
  constructor() {
    super('API unreachable');
    this.name = 'ApiUnreachableError';
  }
}

/**
 * Readiness of the API and its database. A 503 is a valid, typed answer
 * ("API up, database down"); a network failure means the API itself is down.
 */
export async function fetchReadiness(signal?: AbortSignal): Promise<Readiness> {
  let response: Response;
  try {
    response = await fetch('/health/ready', { signal, headers: { accept: 'application/json' } });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiUnreachableError();
  }
  if (response.status !== 200 && response.status !== 503) throw new ApiUnreachableError();
  const parsed = readinessSchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) throw new ApiUnreachableError();
  return parsed.data;
}

/** Liveness of the API process itself (`GET /health`). */
export async function fetchLiveness(signal?: AbortSignal): Promise<Liveness> {
  let response: Response;
  try {
    response = await fetch('/health', { signal, headers: { accept: 'application/json' } });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiUnreachableError();
  }
  if (!response.ok) throw new ApiUnreachableError();
  const parsed = livenessSchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) throw new ApiUnreachableError();
  return parsed.data;
}
