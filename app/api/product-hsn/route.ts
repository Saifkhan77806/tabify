import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { normalizeProductName } from "@/lib/product-name";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const saveSchema = z.object({
  products: z.array(z.string().trim().min(1)).min(1).max(5000),
  hsnCode: z
    .string()
    .trim()
    .regex(/^\d{2,10}$/, "HSN code must be 2–10 digits"),
});

/** GET /api/product-hsn — every saved product → HSN mapping. */
export async function GET() {
  try {
    const rows = await prisma.productHsn.findMany({
      orderBy: { productName: "asc" },
      select: { productName: true, hsnCode: true, updatedAt: true },
    });
    return NextResponse.json(rows);
  } catch (err) {
    console.error("Failed to list product HSN codes:", err);
    return NextResponse.json({ error: "Failed to load HSN codes" }, { status: 500 });
  }
}

/**
 * PUT /api/product-hsn — save (or change) the HSN code for products.
 * Body: { products: string[], hsnCode: string }
 * Existing products get the new code; new products are added.
 */
export async function PUT(req: NextRequest) {
  const parsed = saveSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 }
    );
  }

  const { hsnCode } = parsed.data;

  // One entry per normalized name (the same product may be sent twice)
  const byKey = new Map<string, string>();
  for (const name of parsed.data.products) {
    byKey.set(normalizeProductName(name), name.replace(/\s+/g, " ").trim());
  }
  const keys = [...byKey.keys()];

  try {
    const [updated, created] = await prisma.$transaction([
      prisma.productHsn.updateMany({
        where: { normalizedName: { in: keys } },
        data: { hsnCode },
      }),
      prisma.productHsn.createMany({
        data: keys.map((key) => ({
          normalizedName: key,
          productName: byKey.get(key)!,
          hsnCode,
        })),
        skipDuplicates: true, // already existed -> handled by updateMany above
      }),
    ]);

    return NextResponse.json({
      hsnCode,
      saved: keys.length,
      updated: updated.count,
      created: created.count,
    });
  } catch (err) {
    console.error("Failed to save product HSN codes:", err);
    return NextResponse.json({ error: "Failed to save HSN codes" }, { status: 500 });
  }
}
