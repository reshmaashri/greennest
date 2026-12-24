import { GreenNestApp } from "@/components/GreenNestApp";
import { requireRole } from "@/lib/auth";
import { Role } from "@prisma/client";
import { redirect } from "next/navigation";

export default async function AdminPage() {
  if (!(await requireRole(Role.ADMIN))) redirect("/auth");
  return <GreenNestApp mode="admin" />;
}
