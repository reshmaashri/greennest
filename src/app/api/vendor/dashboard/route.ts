import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { sessionFromRequest } from "@/lib/auth";
import { errorResponse, forbidden, parseJson, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const session = await sessionFromRequest(request);
  if (!session) return unauthorized();
  if (session.role !== Role.VENDOR) return forbidden();
  const nursery = await prisma.nursery.findUnique({ where: { ownerId: session.userId } });
  const gardener = await prisma.gardener.findUnique({ where: { userId: session.userId } });
  if (!nursery && !gardener) return errorResponse("Vendor profile not found.", 404);
  const [products, orders, bookings, completed] = await Promise.all([
    nursery ? prisma.product.findMany({ where: { nurseryId: nursery.id }, orderBy: { name: "asc" } }) : [],
    nursery ? prisma.order.findMany({
      where: { items: { some: { product: { nurseryId: nursery.id } } } },
      include: { user: { select: { name: true } }, items: { where: { product: { nurseryId: nursery.id } }, include: { product: true } } },
      orderBy: { createdAt: "desc" }, take: 20,
    }) : [],
    gardener ? prisma.serviceBooking.findMany({
      where: { gardenerId: gardener.id }, include: { user: { select: { name: true } } }, orderBy: { scheduledAt: "asc" }, take: 20,
    }) : [],
    gardener ? prisma.serviceBooking.aggregate({ where: { gardenerId: gardener.id, status: "COMPLETED" }, _sum: { hourlyRate: true } }) : { _sum: { hourlyRate: null } },
  ]);
  return NextResponse.json({
    nursery,
    gardener: gardener ? { ...gardener, specialties: parseJson(gardener.specialties, []), availableSlots: parseJson(gardener.availableSlots, []) } : null,
    products,
    orders,
    bookings,
    earnings: completed._sum.hourlyRate ?? 0,
  });
}
