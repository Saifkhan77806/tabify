import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/db-health — checks that the app can reach the Neon database. */
export async function GET() {
  const started = Date.now();
  try {
    const [row] = await prisma.$queryRaw<
      { database: string; version: string }[]
    >`SELECT current_database()::text AS database, version()::text AS version`;

    return NextResponse.json({
      status: "ok",
      database: row.database,
      version: row.version,
      latencyMs: Date.now() - started,
    });
  } catch (err) {
    console.error("Database health check failed:", err);
    return NextResponse.json(
      { status: "error", message: "Could not connect to the database" },
      { status: 503 }
    );
  }
}
