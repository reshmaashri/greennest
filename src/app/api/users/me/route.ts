import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sessionFromRequest } from "@/lib/auth";
import { errorResponse, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  address: z.string().trim().max(300).optional(),
  city: z.string().trim().max(100).optional(),
  notificationPrefs: z.record(z.string(), z.boolean()).optional(),
});

export async function PATCH(request: NextRequest) {
  const session = await sessionFromRequest(request);
  if (!session) return unauthorized();
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) return errorResponse("Provide valid profile fields to update.");
  const { notificationPrefs, ...fields } = parsed.data;
  const user = await prisma.user.update({
    where: { id: session.userId },
    data: { ...fields, ...(notificationPrefs ? { notificationPrefs: JSON.stringify(notificationPrefs) } : {}) },
    select: { id: true, name: true, email: true, role: true, address: true, city: true, notificationPrefs: true },
  });
  return NextResponse.json({ ...user, notificationPrefs: JSON.parse(user.notificationPrefs) });
}
