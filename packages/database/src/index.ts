import { PrismaClient } from '@prisma/client';

/**
 * Singleton PrismaClient.
 *
 * On a single Render instance with Supabase's pooled (PgBouncer) connection,
 * we keep ONE client. The global guard prevents exhausting connections during
 * dev hot-reload. No Redis / connection pool of our own in MVP.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export * from '@prisma/client';
