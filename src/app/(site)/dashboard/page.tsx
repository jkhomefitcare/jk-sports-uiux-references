import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase-server";
import ClientDashboard from "./ClientDashboard";

export const metadata: Metadata = { title: "My Dashboard — JK Sports & Wellness" };

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  const meta = user.user_metadata ?? {};
  return (
    <ClientDashboard
      user={{
        id: user.id,
        email: user.email ?? null,
        name: (meta.full_name as string) ?? (meta.name as string) ?? user.email?.split("@")[0] ?? "there",
        phone: (meta.phone as string) ?? null,
      }}
    />
  );
}
