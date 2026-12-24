import { GreenNestApp } from "@/components/GreenNestApp";
import { requireRole } from "@/lib/auth";
import { Role } from "@prisma/client";
import { redirect } from "next/navigation";

export default async function OrdersPage() {
  if (!(await requireRole(Role.CUSTOMER))) redirect("/auth");
  return <GreenNestApp mode="orders" />;
}
