import { NextRequest, NextResponse } from "next/server";
import { sessionFromRequest } from "@/lib/auth";
import { unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const session = await sessionFromRequest(request);
  if (!session) return unauthorized();
  const [orders, bookings] = await Promise.all([
    prisma.order.findMany({ where: { userId: session.userId }, include: { items: { include: { product: true } } }, orderBy: { createdAt: "desc" } }),
    prisma.serviceBooking.findMany({ where: { userId: session.userId }, include: { gardener: true }, orderBy: { createdAt: "desc" } }),
  ]);
  return NextResponse.json({ orders, bookings });
}
