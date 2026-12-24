import { compare } from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { setSessionCookie } from "@/lib/auth";

const schema = z.object({ email: z.string().email(), password: z.string().min(1) });

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("Enter a valid email and password.");
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (!user || !(await compare(parsed.data.password, user.passwordHash))) return errorResponse("Email or password is incorrect.", 401);
  const response = NextResponse.json({ id: user.id, name: user.name, email: user.email, role: user.role });
  await setSessionCookie(response, { userId: user.id, name: user.name, email: user.email, role: user.role });
  return response;
}
