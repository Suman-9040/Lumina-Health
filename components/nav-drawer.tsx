"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MaterialIcon } from "@/components/material-icon";
import { NAV_ITEMS } from "@/components/nav-links";
import type { Staff } from "@/lib/types";

function isActive(href: string, pathname: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function NavDrawer({ staff }: { staff: Staff }) {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex flex-col gap-sm p-sm w-[240px] border-r border-outline-variant bg-surface shrink-0">
      <div className="flex items-center gap-xs p-xs mb-md">
        <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
          <MaterialIcon name="medical_services" className="text-white" filled />
        </div>
        <div>
          <p className="font-label-md text-label-md text-primary font-bold">
            {staff.name}
          </p>
          <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">
            {staff.role}
          </p>
        </div>
      </div>
      <nav className="flex flex-col gap-xs">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href, pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-sm p-sm rounded-lg transition-all duration-200 ${
                active
                  ? "text-primary font-bold bg-surface-container-low border-b-2 border-primary pb-1"
                  : "text-on-surface-variant hover:bg-surface-container-high"
              }`}
            >
              <MaterialIcon name={item.icon} filled={active} />
              <span className="font-label-md text-label-md">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
