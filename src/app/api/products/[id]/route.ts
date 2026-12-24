import { Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sessionFromRequest } from "@/lib/auth";
import { errorResponse, forbidden, parseJson, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Context) {
  const { id } = await params;
  const product = await prisma.product.findFirst({
    where: { id, nursery: { verifiedStatus: "APPROVED" } },
    include: { nursery: { select: { name: true, city: true } } },
  });
  return product
    ? NextResponse.json({ ...product, careGuide: parseJson(product.careGuide, {}) })
    : errorResponse("Product not found.", 404);
}

const patchSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  category: z.enum(["INDOOR", "OUTDOOR", "SEEDS", "POTS", "TOOLS"]).optional(),
  price: z.number().positive().optional(),
  stockQty: z.number().int().min(0).optional(),
  careGuide: z.record(z.string(), z.unknown()).optional(),
  imageUrl: z.string().max(500).optional(),
  featured: z.boolean().optional(),
  description: z.string().max(1000).optional(),
});

export async function PATCH(request: NextRequest, { params }: Context) {
  const session = await sessionFromRequest(request);
  if (!session) return unauthorized();
  if (session.role !== Role.VENDOR) return forbidden();
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) return errorResponse("Provide valid product fields to update.");
  const { id } = await params;
  const product = await prisma.product.findFirst({ where: { id, nursery: { ownerId: session.userId } } });
  if (!product) return errorResponse("Product not found.", 404);
  const { careGuide, ...fields } = parsed.data;
  const updated = await prisma.product.update({
    where: { id },
    data: { ...fields, ...(careGuide ? { careGuide: JSON.stringify(careGuide) } : {}) },
  });
  return NextResponse.json({ ...updated, careGuide: parseJson(updated.careGuide, {}) });
}
