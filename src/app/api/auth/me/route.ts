import { NextResponse } from "next/server";
import { sessionFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseJson, unauthorized } from "@/lib/http";

export async function GET() {
  const session = await sessionFromRequest();
  if (!session) return unauthorized();
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true, address: true, city: true, notificationPrefs: true, createdAt: true },
  });
  return user
    ? NextResponse.json({ ...user, notificationPrefs: parseJson(user.notificationPrefs, {}) })
    : unauthorized();
}
