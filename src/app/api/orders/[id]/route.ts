import { NextRequest, NextResponse } from "next/server";
import { sessionFromRequest } from "@/lib/auth";
import { errorResponse, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Context) {
  const session = await sessionFromRequest(request);
  if (!session) return unauthorized();
  const { id } = await params;
  const order = await prisma.order.findFirst({
    where: {
      id,
      ...(session.role === "VENDOR" ? { items: { some: { product: { nursery: { ownerId: session.userId } } } } } : { userId: session.userId }),
    },
    include: { items: { include: { product: true } } },
  });
  return order ? NextResponse.json(order) : errorResponse("Order not found.", 404);
}
