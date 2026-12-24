import { hash } from "bcryptjs";
import { Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
import { setSessionCookie } from "@/lib/auth";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().transform((v) => v.toLowerCase()),
  password: z.string().min(8).max(100),
  role: z.enum(["CUSTOMER", "VENDOR"]).default("CUSTOMER"),
});

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("Enter a name, valid email, and password (8+ characters).");
  const { name, email, password, role } = parsed.data;
  if (await prisma.user.findUnique({ where: { email } })) return errorResponse("That email is already registered.", 409);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: await hash(password, 12),
      role: role as Role,
      ...(role === "VENDOR" ? {
        nursery: { create: { name: `${name}'s Nursery`, city: "Portland", licenseId: `PENDING-${Date.now()}` } },
      } : {}),
    },
  });
  const response = NextResponse.json({ id: user.id, name: user.name, email: user.email, role: user.role }, { status: 201 });
  await setSessionCookie(response, { userId: user.id, name: user.name, email: user.email, role: user.role });
  return response;
}
