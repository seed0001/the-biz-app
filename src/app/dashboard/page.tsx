export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import AppShell from "@/components/AppShell";
import { formatCurrency } from "@/lib/utils";
import {
  Users, TrendingUp, FileText, Package,
  ShieldAlert, DollarSign, AlertTriangle, Sparkles,
} from "lucide-react";

async function getDashboardData() {
  const business = await prisma.business.findFirst();
  if (!business) return null;

  const [employees, deals, invoices, products, compliance, tasks, recentExpenses] = await Promise.all([
    prisma.employee.count({ where: { businessId: business.id, status: "active" } }),
    prisma.deal.aggregate({
      where: { businessId: business.id, stage: { notIn: ["closed_won", "closed_lost"] } },
      _sum: { value: true }, _count: true,
    }),
    prisma.invoice.aggregate({
      where: { businessId: business.id, status: { in: ["sent", "overdue"] } },
      _sum: { total: true }, _count: true,
    }),
    prisma.product.findMany({
      where: { businessId: business.id, active: true },
      select: { stock: true, minStock: true, name: true },
    }),
    prisma.complianceItem.findMany({
      where: { businessId: business.id, status: { in: ["pending", "overdue"] } },
      orderBy: { dueDate: "asc" },
      take: 5,
    }),
    prisma.task.findMany({
      where: { businessId: business.id, status: "todo" },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.expense.aggregate({
      where: { businessId: business.id },
      _sum: { amount: true },
    }),
  ]);

  const lowStock = products.filter((p) => p.stock <= p.minStock);

  return {
    business,
    kpis: {
      employees,
      pipelineValue: deals._sum.value || 0,
      openDeals: deals._count,
      receivables: invoices._sum.total || 0,
      unpaidInvoices: invoices._count,
      lowStock: lowStock.length,
      totalExpenses: recentExpenses._sum.amount || 0,
      compliancePending: compliance.length,
    },
    compliance,
    tasks,
    lowStock,
  };
}

const KpiCard = ({
  label, value, sub, icon: Icon, color = "var(--accent)", warn,
}: {
  label: string; value: string; sub?: string;
  icon: React.ElementType; color?: string; warn?: boolean;
}) => (
  <div className="card" style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
    <div style={{
      width: 40, height: 40, borderRadius: 10,
      background: `${color}20`, display: "flex",
      alignItems: "center", justifyContent: "center", flexShrink: 0,
    }}>
      <Icon size={18} color={color} />
    </div>
    <div>
      <div style={{ color: "var(--muted)", fontSize: 12, marginBottom: 2 }}>{label}</div>
      <div style={{
        fontSize: 22, fontWeight: 700,
        color: warn ? "var(--warning)" : "var(--foreground)",
      }}>{value}</div>
      {sub && <div style={{ color: "var(--muted)", fontSize: 12 }}>{sub}</div>}
    </div>
  </div>
);

export default async function DashboardPage() {
  const data = await getDashboardData();
  if (!data) return null;

  const { business, kpis, compliance, tasks, lowStock } = data;
  const bizName = business.name || "Your Business";
  const missing = [];
  if (!business.taxId) missing.push("EIN / Tax ID");
  if (!business.entityType) missing.push("Entity type");
  if (!business.email) missing.push("Business email");

  return (
    <AppShell businessName={business.name}>
      <div style={{ maxWidth: 1100 }}>
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>
            {bizName} — Command Center
          </h1>
          <p style={{ color: "var(--muted)", marginTop: 4 }}>
            {business.industry} · {business.entityType || "Entity type not set"} · {business.stage}
          </p>
        </div>

        {/* Missing info alert */}
        {missing.length > 0 && (
          <div style={{
            background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.3)",
            borderRadius: 10, padding: "14px 16px", marginBottom: 24,
            display: "flex", gap: 12, alignItems: "flex-start",
          }}>
            <AlertTriangle size={16} color="var(--warning)" style={{ marginTop: 2 }} />
            <div>
              <strong>Action needed:</strong> Your business profile is missing:{" "}
              <strong>{missing.join(", ")}</strong>.{" "}
              <a href="/settings" style={{ color: "var(--accent)" }}>
                Complete your profile →
              </a>
            </div>
          </div>
        )}

        {/* KPI Grid */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
          gap: 14, marginBottom: 28,
        }}>
          <KpiCard label="Active Employees" value={String(kpis.employees)} icon={Users} />
          <KpiCard
            label="Pipeline Value"
            value={formatCurrency(kpis.pipelineValue)}
            sub={`${kpis.openDeals} open deals`}
            icon={TrendingUp}
            color="var(--success)"
          />
          <KpiCard
            label="Outstanding Invoices"
            value={formatCurrency(kpis.receivables)}
            sub={`${kpis.unpaidInvoices} unpaid`}
            icon={FileText}
            color="var(--warning)"
            warn={kpis.unpaidInvoices > 0}
          />
          <KpiCard
            label="Low Stock Items"
            value={String(kpis.lowStock)}
            icon={Package}
            color={kpis.lowStock > 0 ? "var(--danger)" : "var(--success)"}
            warn={kpis.lowStock > 0}
          />
          <KpiCard
            label="Total Expenses"
            value={formatCurrency(kpis.totalExpenses)}
            icon={DollarSign}
            color="var(--muted)"
          />
          <KpiCard
            label="Compliance Items"
            value={String(kpis.compliancePending)}
            sub="pending action"
            icon={ShieldAlert}
            color={kpis.compliancePending > 0 ? "var(--danger)" : "var(--success)"}
            warn={kpis.compliancePending > 0}
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          {/* Compliance */}
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
              <h3 style={{ fontWeight: 600 }}>Compliance To-Do</h3>
              <a href="/compliance" style={{ color: "var(--accent)", fontSize: 13 }}>View all</a>
            </div>
            {compliance.length === 0 ? (
              <p style={{ color: "var(--muted)" }}>All clear!</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {compliance.map((item) => (
                  <div key={item.id} style={{
                    padding: "10px 12px", borderRadius: 7,
                    background: "rgba(255,255,255,0.03)",
                    borderLeft: "3px solid var(--warning)",
                  }}>
                    <div style={{ fontWeight: 500, marginBottom: 2 }}>{item.title}</div>
                    {item.agency && (
                      <div style={{ color: "var(--muted)", fontSize: 12 }}>{item.agency}</div>
                    )}
                    {item.dueDate && (
                      <div style={{ color: "var(--warning)", fontSize: 12, marginTop: 2 }}>
                        Due: {item.dueDate}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tasks + Low Stock */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {tasks.length > 0 && (
              <div className="card">
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
                  <h3 style={{ fontWeight: 600 }}>Open Tasks</h3>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {tasks.map((t) => (
                    <div key={t.id} style={{
                      display: "flex", gap: 10, alignItems: "center",
                      padding: "8px 0", borderBottom: "1px solid var(--card-border)",
                    }}>
                      <div style={{
                        width: 8, height: 8, borderRadius: "50%", flexShrink: 0,
                        background: t.priority === "high" ? "var(--danger)"
                          : t.priority === "medium" ? "var(--warning)" : "var(--muted)",
                      }} />
                      <span style={{ fontSize: 13 }}>{t.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {lowStock.length > 0 && (
              <div className="card">
                <h3 style={{ fontWeight: 600, marginBottom: 14 }}>Low Stock Alert</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {lowStock.slice(0, 4).map((p, i) => (
                    <div key={i} style={{
                      display: "flex", justifyContent: "space-between",
                      fontSize: 13, padding: "6px 0",
                      borderBottom: "1px solid var(--card-border)",
                    }}>
                      <span>{p.name}</span>
                      <span style={{ color: "var(--danger)" }}>{p.stock} left</span>
                    </div>
                  ))}
                </div>
                <a href="/inventory" style={{ color: "var(--accent)", fontSize: 13, marginTop: 10, display: "block" }}>
                  Manage inventory →
                </a>
              </div>
            )}
            <div className="card" style={{
              background: "rgba(99,102,241,0.08)",
              border: "1px solid rgba(99,102,241,0.2)",
              padding: 16,
            }}>
              <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
                <Sparkles size={16} color="var(--accent)" />
                <strong style={{ fontSize: 13 }}>AI Assistant</strong>
              </div>
              <p style={{ color: "var(--muted)", fontSize: 13, marginBottom: 12 }}>
                Ask anything about your business — payroll questions, compliance steps, growth strategy.
              </p>
              <a href="/ai">
                <button className="btn-primary" style={{ width: "100%", justifyContent: "center", display: "flex" }}>
                  Open AI Assistant
                </button>
              </a>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
