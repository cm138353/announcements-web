import Link from "next/link";
import { LogoutButton } from "./logout-button";
import { NavLinks } from "./nav-links";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link
              href="/announcements"
              className="text-lg font-semibold text-gray-900"
            >
              Announcements
            </Link>
            <NavLinks />
          </div>
          <LogoutButton />
        </div>
      </nav>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
