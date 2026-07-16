"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/announcements", label: "History" },
  { href: "/announcements/new", label: "Create" },
  { href: "/settings/discord", label: "Discord" },
];

export function NavLinks() {
  const pathname = usePathname();

  return (
    <div className="flex items-center gap-1">
      {navItems.map(({ href, label }) => {
        const isActive =
          href === "/announcements"
            ? pathname === "/announcements"
            : pathname.startsWith(href);

        return (
          <Link
            key={href}
            href={href}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              isActive
                ? "bg-blue-50 text-blue-700"
                : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </div>
  );
}
