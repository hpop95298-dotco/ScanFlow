import type { FastifyPluginAsync } from 'fastify';
import { PROJECT_CREDITS } from '@scanflow/shared';
import { API_VERSION } from '../../version';

/** GET /api/v1/meta — public product identity and credits (no tenant data). */
export const metaRoutes: FastifyPluginAsync = async (app) => {
  app.get('/meta', async () => ({
    product: PROJECT_CREDITS.projectName,
    category: PROJECT_CREDITS.officialCategory,
    tagline: PROJECT_CREDITS.tagline,
    credits: {
      conceptAndDirection: PROJECT_CREDITS.conceptAndDirection,
      contributors: PROJECT_CREDITS.contributors,
    },
    apiVersion: API_VERSION,
  }));
};
