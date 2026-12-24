import { DeliveryType, Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sessionFromRequest } from "@/lib/auth";
import { errorResponse, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  deliveryType: z.nativeEnum(DeliveryType),
  address: z.string().trim().min(3).max(300),
  items: z.array(z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(99) })).min(1).max(50),
});

export async function POST(request: NextRequest) {
  const session = await sessionFromRequest(request);
  if (!session) return unauthorized();
  if (session.role !== Role.CUSTOMER) return errorResponse("Only customers can place orders.", 403);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("Order details are invalid.");
  const collapsed = new Map<string, number>();
  for (const item of parsed.data.items) collapsed.set(item.productId, (collapsed.get(item.productId) ?? 0) + item.quantity);
  try {
    const order = await prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: [...collapsed.keys()] }, nursery: { verifiedStatus: "APPROVED" } },
      });
      if (products.length !== collapsed.size) throw new Error("A product is no longer available.");
      let totalAmount = 0;
      const items = products.map((product) => {
        const quantity = collapsed.get(product.id)!;
        if (product.stockQty < quantity) throw new Error(`${product.name} does not have enough stock.`);
        totalAmount += product.price * quantity;
        return { productId: product.id, quantity, unitPrice: product.price };
      });
      for (const item of items) {
        const update = await tx.product.updateMany({
          where: { id: item.productId, stockQty: { gte: item.quantity } },
          data: { stockQty: { decrement: item.quantity } },
        });
        if (update.count !== 1) throw new Error("Stock changed while placing your order. Please try again.");
      }
      return tx.order.create({
        data: {
          userId: session.userId,
          deliveryType: parsed.data.deliveryType,
          address: parsed.data.address,
          totalAmount: Math.round(totalAmount * 100) / 100,
          items: { create: items },
        },
        include: { items: { include: { product: true } } },
      });
    });
    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "Could not place order.", 409);
  }
}
