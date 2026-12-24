import { BookingStatus, Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sessionFromRequest } from "@/lib/auth";
import { errorResponse, parseJson, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ id: string }> };
const schema = z.object({ status: z.nativeEnum(BookingStatus) });

export async function PATCH(request: NextRequest, { params }: Context) {
  const session = await sessionFromRequest(request);
  if (!session) return unauthorized();
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("Booking status is invalid.");
  const { id } = await params;
  const booking = await prisma.serviceBooking.findUnique({ where: { id }, include: { gardener: true } });
  if (!booking) return errorResponse("Booking not found.", 404);
  const next = parsed.data.status;
  const isVendor = session.role === Role.VENDOR && booking.gardener.userId === session.userId;
  const isCustomer = session.role === Role.CUSTOMER && booking.userId === session.userId;
  const vendorTransition = isVendor && (
    (booking.status === "REQUESTED" && ["CONFIRMED", "CANCELLED"].includes(next)) ||
    (booking.status === "CONFIRMED" && next === "IN_PROGRESS") ||
    (booking.status === "IN_PROGRESS" && next === "COMPLETED")
  );
  const customerTransition = isCustomer && ["REQUESTED", "CONFIRMED"].includes(booking.status) && next === "CANCELLED";
  if (!vendorTransition && !customerTransition) return errorResponse("You cannot make that status change.", 403);
  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.serviceBooking.update({ where: { id }, data: { status: next } });
    if (next === BookingStatus.CANCELLED) {
      const slots = parseJson<string[]>(booking.gardener.availableSlots, []);
      const slot = booking.scheduledAt.toISOString();
      if (!slots.includes(slot)) {
        await tx.gardener.update({
          where: { id: booking.gardenerId },
          data: { availableSlots: JSON.stringify([...slots, slot].sort()) },
        });
      }
    }
    return result;
  });
  return NextResponse.json(updated);
}
