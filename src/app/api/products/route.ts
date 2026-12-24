import { ProductCategory, Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sessionFromRequest } from "@/lib/auth";
import { errorResponse, forbidden, parseJson, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  if (category && category !== "ALL" && !Object.values(ProductCategory).includes(category as ProductCategory)) {
    return errorResponse("Unknown product category.");
  }
  const search = searchParams.get("search")?.trim();
  const maxPrice = Number(searchParams.get("maxPrice"));
  const products = await prisma.product.findMany({
    where: {
      ...(category && category !== "ALL" ? { category: category as ProductCategory } : {}),
      ...(search ? { OR: [{ name: { contains: search } }, { description: { contains: search } }] } : {}),
      ...(searchParams.has("maxPrice") && Number.isFinite(maxPrice) && maxPrice >= 0 ? { price: { lte: maxPrice } } : {}),
      nursery: { verifiedStatus: "APPROVED" },
    },
    include: { nursery: { select: { name: true, city: true } } },
    orderBy: [{ featured: "desc" }, { name: "asc" }],
  });
  return NextResponse.json(products.map((p) => ({ ...p, careGuide: parseJson(p.careGuide, {}) })));
}

const createSchema = z.object({
  name: z.string().trim().min(2).max(100),
  category: z.nativeEnum(ProductCategory),
  price: z.number().positive(),
  stockQty: z.number().int().min(0),
  careGuide: z.record(z.string(), z.unknown()).default({}),
  imageUrl: z.string().max(500).default(""),
  featured: z.boolean().default(false),
  description: z.string().max(1000).default(""),
});

export async function POST(request: NextRequest) {
  const session = await sessionFromRequest(request);
  if (!session) return unauthorized();
  if (session.role !== Role.VENDOR) return forbidden();
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("Product details are invalid.");
  const nursery = await prisma.nursery.findUnique({ where: { ownerId: session.userId } });
  if (!nursery) return errorResponse("Set up a nursery profile before adding products.", 409);
  const product = await prisma.product.create({
    data: { ...parsed.data, careGuide: JSON.stringify(parsed.data.careGuide), nurseryId: nursery.id },
  });
  return NextResponse.json(product, { status: 201 });
}
