import { Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sessionFromRequest } from "@/lib/auth";
import { errorResponse, parseJson, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  gardenerId: z.string().min(1),
  serviceType: z.string().trim().min(3).max(100),
  scheduledAt: z.string().datetime(),
  address: z.string().trim().min(5).max(300),
  notes: z.string().max(1000).default(""),
});

export async function POST(request: NextRequest) {
  const session = await sessionFromRequest(request);
  if (!session) return unauthorized();
  if (session.role !== Role.CUSTOMER) return errorResponse("Only customers can request gardener visits.", 403);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || new Date(parsed.data?.scheduledAt ?? 0) <= new Date()) return errorResponse("Choose a valid future visit time and provide the required details.");
  const gardener = await prisma.gardener.findFirst({ where: { id: parsed.data.gardenerId, verifiedStatus: "APPROVED" } });
  if (!gardener) return errorResponse("Gardener not found.", 404);
  const availableSlots = parseJson<string[]>(gardener.availableSlots, []);
  if (!availableSlots.includes(parsed.data.scheduledAt)) return errorResponse("That visit time is no longer available.", 409);
  const scheduledAt = new Date(parsed.data.scheduledAt);
  const booking = await prisma.$transaction(async (tx) => {
    const alreadyBooked = await tx.serviceBooking.findFirst({
      where: { gardenerId: gardener.id, scheduledAt, status: { not: "CANCELLED" } },
    });
    if (alreadyBooked) throw new Error("That visit time has already been requested.");
    const created = await tx.serviceBooking.create({
      data: { ...parsed.data, scheduledAt, userId: session.userId, hourlyRate: gardener.hourlyRate },
    });
    await tx.gardener.update({
      where: { id: gardener.id },
      data: { availableSlots: JSON.stringify(availableSlots.filter((slot) => slot !== parsed.data.scheduledAt)) },
    });
    return created;
  }).catch((error: unknown) => {
    if (error instanceof Error && error.message === "That visit time has already been requested.") return null;
    throw error;
  });
  return booking
    ? NextResponse.json(booking, { status: 201 })
    : errorResponse("That visit time has already been requested.", 409);
}
