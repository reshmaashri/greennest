import { NextRequest, NextResponse } from "next/server";
import { parseJson } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim();
  const specialty = searchParams.get("specialty")?.trim().toLowerCase();
  const gardeners = await prisma.gardener.findMany({
    where: {
      verifiedStatus: "APPROVED",
      ...(search ? { OR: [{ name: { contains: search } }, { bio: { contains: search } }] } : {}),
    },
    include: { user: { select: { city: true } } },
    orderBy: [{ rating: "desc" }, { reviewCount: "desc" }],
  });
  return NextResponse.json(gardeners
    .map((g) => ({ ...g, specialties: parseJson<string[]>(g.specialties, []), availableSlots: parseJson<string[]>(g.availableSlots, []), city: g.user.city }))
    .filter((g) => !specialty || g.specialties.some((s) => s.toLowerCase().includes(specialty))));
}
