import { NextRequest, NextResponse } from "next/server";
import { sessionFromRequest } from "@/lib/auth";
import { errorResponse, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Context) {
  const session = await sessionFromRequest(request);
  if (!session) return unauthorized();
  const { id } = await params;
  const booking = await prisma.serviceBooking.findFirst({
    where: {
      id,
      ...(session.role === "VENDOR" ? { gardener: { userId: session.userId } } : { userId: session.userId }),
    },
    include: { gardener: true, user: { select: { name: true } } },
  });
  return booking ? NextResponse.json(booking) : errorResponse("Visit not found.", 404);
}
