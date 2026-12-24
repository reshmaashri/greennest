import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { sessionFromRequest } from "@/lib/auth";
import { forbidden, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const session = await sessionFromRequest(request);
  if (!session) return unauthorized();
  if (session.role !== Role.ADMIN) return forbidden();
  const [users, products, nurseries, gardeners, pendingNurseries, pendingGardeners, orders, bookings, revenue] = await Promise.all([
    prisma.user.count(),
    prisma.product.count(),
    prisma.nursery.count(),
    prisma.gardener.count(),
    prisma.nursery.findMany({ where: { verifiedStatus: "PENDING" }, include: { owner: { select: { name: true, email: true } } } }),
    prisma.gardener.findMany({ where: { verifiedStatus: "PENDING" }, include: { user: { select: { name: true, email: true } } } }),
    prisma.order.count(),
    prisma.serviceBooking.count(),
    prisma.order.aggregate({ where: { status: { not: "CANCELLED" } }, _sum: { totalAmount: true } }),
  ]);
  return NextResponse.json({
    users, products, nurseries, gardeners, orders, bookings,
    revenue: revenue._sum.totalAmount ?? 0,
    pendingNurseries, pendingGardeners,
  });
}
