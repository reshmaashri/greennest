import { GreenNestApp } from "@/components/GreenNestApp";
import { requireRole } from "@/lib/auth";
import { Role } from "@prisma/client";
import { redirect } from "next/navigation";

export default async function VendorPage() {
  if (!(await requireRole(Role.VENDOR))) redirect("/auth");
  return <GreenNestApp mode="vendor" />;
}
