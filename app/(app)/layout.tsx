import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const staff = await getSessionUser();
  if (!staff) redirect("/login");
  return <AppShell staff={staff}>{children}</AppShell>;
}
