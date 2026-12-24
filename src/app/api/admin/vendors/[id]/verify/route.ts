import { Role, VerificationStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sessionFromRequest } from "@/lib/auth";
import { errorResponse, forbidden, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ id: string }> };
const schema = z.object({ status: z.enum(["APPROVED", "REJECTED"]) });

export async function PATCH(request: NextRequest, { params }: Context) {
  const session = await sessionFromRequest(request);
  if (!session) return unauthorized();
  if (session.role !== Role.ADMIN) return forbidden();
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("Choose approve or reject.");
  const { id } = await params;
  const status = parsed.data.status as VerificationStatus;
  const nursery = await prisma.nursery.findUnique({ where: { id } });
  if (nursery) return NextResponse.json(await prisma.nursery.update({ where: { id }, data: { verifiedStatus: status } }));
  const gardener = await prisma.gardener.findUnique({ where: { id } });
  if (gardener) return NextResponse.json(await prisma.gardener.update({ where: { id }, data: { verifiedStatus: status } }));
  return errorResponse("Vendor application not found.", 404);
}
