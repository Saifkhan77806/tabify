import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { normalizeProductName } from "@/lib/product-name";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const lookupSchema = z.object({
  products: z.array(z.string()).max(20000),
});

/**
 * POST /api/product-hsn/lookup — find saved HSN codes for a report's products.
 * Body:     { products: string[] }   (names exactly as they appear in the report)
 * Response: { codes: { [productName]: hsnCode } }  only products with a saved code
 */
export async function POST(req: NextRequest) {
  const parsed = lookupSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const products = parsed.data.products.filter((p) => p.trim());
  if (products.length === 0) return NextResponse.json({ codes: {} });

  try {
    const keys = [...new Set(products.map(normalizeProductName))];
    const rows = await prisma.productHsn.findMany({
      where: { normalizedName: { in: keys } },
      select: { normalizedName: true, hsnCode: true },
    });
    const hsnByKey = new Map(rows.map((r) => [r.normalizedName, r.hsnCode]));

    // Answer in terms of the caller's original names
    const codes: Record<string, string> = {};
    for (const name of products) {
      const code = hsnByKey.get(normalizeProductName(name));
      if (code) codes[name] = code;
    }

    return NextResponse.json({ codes });
  } catch (err) {
    console.error("Failed to look up product HSN codes:", err);
    return NextResponse.json({ error: "Failed to load saved HSN codes" }, { status: 500 });
  }
}
