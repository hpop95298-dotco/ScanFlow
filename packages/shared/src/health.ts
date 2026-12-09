import { z } from 'zod';

export const livenessSchema = z.object({
  status: z.literal('ok'),
  service: z.literal('scanflow-api'),
  version: z.string(),
  uptimeSeconds: z.number().nonnegative(),
});
export type Liveness = z.infer<typeof livenessSchema>;

export const dependencyStatusSchema = z.enum(['up', 'down']);

export const readinessSchema = z.object({
  status: z.enum(['ready', 'not_ready']),
  checks: z.object({
    database: z.object({
      status: dependencyStatusSchema,
      latencyMs: z.number().nonnegative().optional(),
      error: z.string().optional(),
    }),
  }),
});
export type Readiness = z.infer<typeof readinessSchema>;
