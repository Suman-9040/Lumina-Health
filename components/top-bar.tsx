import { MaterialIcon } from "@/components/material-icon";
import { SignOutButton } from "@/components/sign-out-button";
import type { Staff } from "@/lib/types";

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export function TopBar({ staff }: { staff: Staff }) {
  return (
    <header className="bg-surface border-b border-outline-variant w-full sticky top-0 z-50">
      <div className="flex justify-between items-center px-sm py-xs w-full max-w-7xl mx-auto h-16">
        <div className="flex items-center gap-xs">
          <span className="font-headline-md text-headline-md font-bold text-primary">
            Lumina Health
          </span>
        </div>
        <div className="flex items-center gap-md">
          <button
            type="button"
            aria-label="Notifications"
            className="material-symbols-outlined text-primary hover:bg-secondary-container transition-colors p-2 rounded-full active:scale-95 duration-200"
          >
            notifications
          </button>
          <div className="flex items-center gap-xs">
            <div className="hidden sm:flex flex-col items-end">
              <span className="font-label-md text-label-md text-on-surface">
                {staff.name}
              </span>
              <span className="text-[10px] text-on-surface-variant uppercase tracking-wider">
                {staff.role}
              </span>
            </div>
            <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center font-label-md text-label-md select-none">
              {initials(staff.name) || <MaterialIcon name="person" className="text-white" />}
            </div>
            <SignOutButton />
          </div>
        </div>
      </div>
    </header>
  );
}
