/**
 * HealthController.ts
 *
 * GET /api/v1/health — Simple liveness probe.
 * No authentication required. Used by load balancers and monitoring.
 */

import type { SailsRequest, SailsResponse } from '../../src/types/sails';

module.exports = {
  /**
   * GET /api/v1/health
   * Returns the current service status and timestamp.
   */
  status: async (_req: SailsRequest, res: SailsResponse): Promise<void> => {
    return res.ok({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'playwright-ai-backend',
      environment: process.env.NODE_ENV ?? 'development',
    });
  },
};
