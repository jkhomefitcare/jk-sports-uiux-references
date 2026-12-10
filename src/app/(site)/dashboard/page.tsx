import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth-server";
import ClientDashboard from "./ClientDashboard";

export const metadata: Metadata = {
  title: "My Dashboard — JK Home Fitcare",
  robots: { index: false, follow: false },
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  return (
    <ClientDashboard
      user={{
        id: user.id,
        email: user.email ?? null,
        name: user.name,
        phone: user.phone,
      }}
    />
  );
}
