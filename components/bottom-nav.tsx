"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MaterialIcon } from "@/components/material-icon";
import { BOTTOM_NAV_ITEMS } from "@/components/nav-links";

function isActive(href: string, pathname: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="md:hidden fixed bottom-0 w-full z-50 border-t border-outline-variant bg-surface flex justify-around items-center h-16 px-2 shadow-lg">
      {BOTTOM_NAV_ITEMS.map((item) => {
        const active = isActive(item.href, pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center px-4 py-1 transition-transform active:scale-90 duration-150 ${
              active
                ? "bg-secondary-container text-primary rounded-full"
                : "text-on-surface-variant hover:bg-surface-container-low"
            }`}
          >
            <MaterialIcon name={item.icon} filled={active} />
            <span className="font-label-sm text-label-sm">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
