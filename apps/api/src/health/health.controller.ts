import { Controller, Get } from '@nestjs/common';
import { prisma } from '@vouch/database';

/**
 * Liveness/readiness probe. Also the endpoint the cron-job.org keep-warm
 * ping hits every ~10 min to defeat Render Free's idle sleep.
 */
@Controller('health')
export class HealthController {
  @Get()
  async check() {
    let db = 'unknown';
    try {
      await prisma.$queryRaw`SELECT 1`;
      db = 'up';
    } catch {
      db = 'down';
    }
    return {
      status: db === 'up' ? 'ok' : 'degraded',
      db,
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
  }
}
