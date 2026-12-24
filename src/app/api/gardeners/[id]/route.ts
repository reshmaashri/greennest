import { NextRequest, NextResponse } from "next/server";
import { parseJson } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Context) {
  const { id } = await params;
  const gardener = await prisma.gardener.findFirst({
    where: { id, verifiedStatus: "APPROVED" },
    include: {
      user: { select: { city: true } },
      reviews: { include: { user: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
  if (!gardener) return NextResponse.json({ error: "Gardener not found." }, { status: 404 });
  return NextResponse.json({
    ...gardener,
    specialties: parseJson<string[]>(gardener.specialties, []),
    availableSlots: parseJson<string[]>(gardener.availableSlots, []),
    city: gardener.user.city,
  });
}
