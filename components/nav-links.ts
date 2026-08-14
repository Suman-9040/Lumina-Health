export type NavItem = {
  href: string;
  label: string;
  icon: string;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: "dashboard" },
  { href: "/book", label: "Book Service", icon: "event_note" },
  { href: "/appointments", label: "Appointments", icon: "calendar_month" },
  { href: "/calendar", label: "Calendar", icon: "calendar_view_month" },
  { href: "/clients", label: "Clients", icon: "group" },
  { href: "/waitlist", label: "Waitlist", icon: "hourglass_bottom" },
  { href: "/reports", label: "Reports", icon: "bar_chart" },
  { href: "/reminders", label: "Reminders", icon: "notifications_active" },
  { href: "/settings", label: "Business Hours", icon: "settings" },
];

export const BOTTOM_NAV_ITEMS: NavItem[] = NAV_ITEMS.slice(0, 4);
