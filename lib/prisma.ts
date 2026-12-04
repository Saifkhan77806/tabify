import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@/lib/generated/prisma/client";

/**
 * Shared Prisma client connected to Neon (Postgres) via the Neon driver adapter.
 * Server-side only: import this from API routes, server components or server actions.
 */
function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Add it to your .env file.");
  }

  const adapter = new PrismaNeon({ connectionString });
  return new PrismaClient({ adapter });
}

// Reuse one client across hot reloads in development, so we don't open
// a new connection pool every time a file changes.
const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createPrismaClient>;
};

function getPrismaClient() {
  const cached = globalForPrisma.prisma;
  // After `prisma generate` (e.g. a schema change) the PrismaClient class is new.
  // A client cached from the old class doesn't know the new models, so make a new one.
  // Never disconnect the old client here: in dev, another route bundle may hold
  // its own copy of the class and still be using that client.
  if (cached && cached instanceof PrismaClient) return cached;
  return createPrismaClient();
}

export const prisma = getPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
