import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";

const COOKIE_NAME = "greennest_session";
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || new TextEncoder().encode(jwtSecret).length < 32) {
  throw new Error("Set JWT_SECRET to a secret of at least 32 characters.");
}
const secret = new TextEncoder().encode(jwtSecret);

export type Session = { userId: string; role: Role; name: string; email: string };

export async function createToken(session: Session) {
  return new SignJWT(session)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

export async function sessionFromRequest(request?: NextRequest): Promise<Session | null> {
  const token = request
    ? request.cookies.get(COOKIE_NAME)?.value
    : (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    if (
      typeof payload.userId !== "string" ||
      typeof payload.name !== "string" ||
      typeof payload.email !== "string" ||
      !Object.values(Role).includes(payload.role as Role)
    ) return null;
    return {
      userId: payload.userId,
      role: payload.role as Role,
      name: payload.name,
      email: payload.email,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(response: NextResponse, session: Session) {
  response.cookies.set(COOKIE_NAME, await createToken(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function requireRole(role: Role) {
  const session = await sessionFromRequest();
  return session?.role === role ? session : null;
}
