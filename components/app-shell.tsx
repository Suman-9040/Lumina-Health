import type { ReactNode } from "react";
import { TopBar } from "@/components/top-bar";
import { NavDrawer } from "@/components/nav-drawer";
import { BottomNav } from "@/components/bottom-nav";
import type { Staff } from "@/lib/types";

export function AppShell({
  children,
  staff,
}: {
  children: ReactNode;
  staff: Staff;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface text-on-surface">
      <TopBar staff={staff} />
      <div className="flex flex-1 w-full max-w-7xl mx-auto">
        <NavDrawer staff={staff} />
        <main className="flex-1 px-margin-mobile md:px-margin-desktop py-lg overflow-y-auto pb-28 md:pb-12">
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
