import Link from "next/link";
import Image from "next/image";
import type { Route } from "next";
import { BarChart3, Boxes, Building2, CalendarDays, Gauge, ListTree, RadioTower, Wifi } from "lucide-react";

const nav: Array<{ href: Route; label: string; icon: typeof Gauge }> = [
  { href: "/", label: "Overview", icon: Gauge },
  { href: "/organizations", label: "Organizations", icon: Building2 },
  { href: "/inventory", label: "Inventory", icon: Boxes },
  { href: "/catalog", label: "Catalog", icon: ListTree },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/sync", label: "Sync", icon: RadioTower }
];

export function AppShell({ children, active }: { children: React.ReactNode; active: string }) {
  return (
    <div className="shell">
      <aside className="sidebar">
        <Link className="brand-lockup" href="/">
          <span className="brand-mark">
            <Image src="/zayflow-logo.png" alt="ZayFlow" width={38} height={38} priority />
          </span>
          <span>
            <strong>ZayFlow</strong>
            <br />
            <span className="muted">Superadmin</span>
          </span>
        </Link>
        <nav className="nav-list" aria-label="Dashboard navigation">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} className={`nav-link ${active === item.href ? "active" : ""}`} href={item.href}>
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-status">
          <p className="metric-label">System state</p>
          <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
            <span className="status"><Wifi size={13} /> Sync online</span>
            <p className="tiny">Fixture data · protocol v1</p>
          </div>
        </div>
      </aside>
      <main className="main">
        <div className="topbar">
          <div className="topbar-title"><CalendarDays size={17} /> Last 30 days · Asia/Yangon reporting</div>
          <div className="toolbar">
            <select className="select" aria-label="Global organization"><option>All organizations</option></select>
            <span className="status">Fresh 4m ago</span>
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
