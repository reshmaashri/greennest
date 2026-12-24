import { GreenNestApp } from "@/components/GreenNestApp";
import { sessionFromRequest } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function ProfilePage() {
  if (!(await sessionFromRequest())) redirect("/auth");
  return <GreenNestApp mode="profile" />;
}
