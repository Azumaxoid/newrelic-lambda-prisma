/**
 * Prisma client initialization and lifecycle management
 * Optimized for AWS Lambda with connection reuse
 */

// Use require instead of import to ensure New Relic instrumentation loads first
// @ts-ignore
const { PrismaClient } = require('@prisma/client');

// Global Prisma instance for connection reuse across Lambda invocations
let prisma: any;

/**
 * Get or create Prisma client instance
 * Reuses connection across Lambda warm starts
 */
export function getPrismaClient(): any {
  if (!prisma) {
    prisma = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
      datasources: {
        db: {
          url: process.env.DATABASE_URL,
        },
      },
    });

    // Connection optimization for serverless
    prisma.$connect().catch((error) => {
      console.error('Failed to connect to database:', error);
      throw error;
    });
  }

  return prisma;
}

/**
 * Disconnect Prisma client (use sparingly in Lambda)
 * Lambda containers are reused, so keeping connections open is beneficial
 */
export async function disconnectPrisma(): Promise<void> {
  if (prisma) {
    await prisma.$disconnect();
    prisma = undefined;
  }
}

/**
 * Health check for database connection
 */
export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    const client = getPrismaClient();
    await client.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    console.error('Database health check failed:', error);
    return false;
  }
}
