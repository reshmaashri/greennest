import { Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sessionFromRequest } from "@/lib/auth";
import { errorResponse, forbidden, parseJson, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ id: string }> };
const schema = z.object({
  availableSlots: z.array(z.string().datetime()).max(100),
});

export async function PATCH(request: NextRequest, { params }: Context) {
  const session = await sessionFromRequest(request);
  if (!session) return unauthorized();
  if (session.role !== Role.VENDOR) return forbidden();
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("Availability slots are invalid.");
  const { id } = await params;
  const gardener = await prisma.gardener.findFirst({ where: { id, userId: session.userId } });
  if (!gardener) return errorResponse("Gardener profile not found.", 404);
  const updated = await prisma.gardener.update({
    where: { id },
    data: { availableSlots: JSON.stringify(parsed.data.availableSlots) },
  });
  return NextResponse.json({ ...updated, availableSlots: parseJson(updated.availableSlots, []) });
}
