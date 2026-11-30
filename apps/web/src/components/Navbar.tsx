"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "Overview" },
  { href: "/inventory", label: "Inventory" },
  { href: "/orders", label: "Orders & Sales" },
  { href: "/payments", label: "Payments & Credit" },
  { href: "/returns", label: "Returns" },
  { href: "/reports", label: "Reports" },
  { href: "/activity", label: "Activity History" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="brand-dot" />
        <span>Order &amp; Inventory</span>
      </div>

      <nav className="sidebar-links">
        {navItems.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${active ? "nav-link-active" : ""}`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <span className="badge badge-muted">Open Mode (No Login)</span>
      </div>
    </aside>
  );
}
