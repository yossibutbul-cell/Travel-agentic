"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, Map, User, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/providers/AuthProvider";

const userNavItems = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/tours", icon: Search, label: "Explore" },
  { href: "/my-tours", icon: Map, label: "My Tours" },
  { href: "/profile", icon: User, label: "Profile" },
];

const agentNavItems = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/tours", icon: Search, label: "Explore" },
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/profile", icon: User, label: "Profile" },
];

export function MobileNav() {
  const pathname = usePathname();
  const { user } = useAuth();

  const isAgent = user?.role === "AGENT";
  const navItems = isAgent ? agentNavItems : userNavItems;

  // Don't show on auth pages
  if (pathname.startsWith("/login") || pathname.startsWith("/register")) {
    return null;
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-background border-t safe-area-pb">
      <div className="flex items-center justify-around h-16">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center flex-1 h-full transition-colors",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              <item.icon className="h-5 w-5" />
              <span className="text-xs mt-1">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
