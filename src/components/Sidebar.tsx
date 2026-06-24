"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  DollarSign,
  Package,
  UserCheck,
  FileText,
  ShieldCheck,
  MessageSquare,
  Settings,
  Building2,
  Brain,
  GitBranch,
} from "lucide-react";

const nav = [
  { href: "/dashboard", label: "Command Center", icon: LayoutDashboard },
  { href: "/hr", label: "HR", icon: Users },
  { href: "/payroll", label: "Payroll", icon: DollarSign },
  { href: "/inventory", label: "Inventory", icon: Package },
  { href: "/crm", label: "CRM", icon: UserCheck },
  { href: "/finance", label: "Finance", icon: FileText },
  { href: "/compliance", label: "Compliance", icon: ShieldCheck },
  { href: "/personas", label: "Personas", icon: Brain },
  { href: "/workflows", label: "Workflows", icon: GitBranch },
  { href: "/ai", label: "AI Assistant", icon: MessageSquare },
];

export default function Sidebar({ businessName }: { businessName?: string | null }) {
  const pathname = usePathname();

  return (
    <aside style={{
      width: "var(--sidebar-width)",
      minHeight: "100vh",
      background: "var(--card)",
      borderRight: "1px solid var(--card-border)",
      display: "flex",
      flexDirection: "column",
      position: "fixed",
      top: 0,
      left: 0,
    }}>
      <div style={{ padding: "20px 16px", borderBottom: "1px solid var(--card-border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: "var(--accent)", display: "flex",
            alignItems: "center", justifyContent: "center",
          }}>
            <Building2 size={18} color="white" />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 13, lineHeight: 1.2 }}>
              {businessName || "My Business"}
            </div>
            <div style={{ color: "var(--muted)", fontSize: 11 }}>Business Suite</div>
          </div>
        </div>
      </div>

      <nav style={{ flex: 1, padding: "12px 8px" }}>
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link key={href} href={href} style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "9px 10px",
              borderRadius: 7,
              marginBottom: 2,
              background: active ? "rgba(99,102,241,0.15)" : "transparent",
              color: active ? "var(--accent)" : "var(--muted)",
              fontWeight: active ? 600 : 400,
              transition: "all 0.15s",
            }}>
              <Icon size={16} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div style={{ padding: "12px 8px", borderTop: "1px solid var(--card-border)" }}>
        <Link href="/settings" style={{
          display: "flex", alignItems: "center", gap: 10,
          padding: "9px 10px", borderRadius: 7,
          color: "var(--muted)",
        }}>
          <Settings size={16} />
          <span>Settings</span>
        </Link>
      </div>
    </aside>
  );
}
