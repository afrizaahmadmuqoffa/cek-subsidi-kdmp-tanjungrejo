import { redirect } from "next/navigation";
import { getSessionUser, landingPathFor } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  redirect(user ? landingPathFor(user.role) : "/login");
}
