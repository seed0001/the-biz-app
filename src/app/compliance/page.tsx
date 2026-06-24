"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { RefreshCw, CheckCircle } from "lucide-react";

type ComplianceItem = {
  id: string; title: string; description?: string; category: string;
  status: string; dueDate?: string; formNumber?: string; agency?: string; notes?: string;
};

const CATEGORY_COLORS: Record<string, string> = {
  tax: "badge-red", license: "badge-blue", registration: "badge-yellow",
  filing: "badge-gray", insurance: "badge-green",
};

const STATUS_COLORS: Record<string, string> = {
  pending: "badge-yellow", complete: "badge-green", overdue: "badge-red", not_applicable: "badge-gray",
};

export default function CompliancePage() {
  const [items, setItems] = useState<ComplianceItem[]>([]);
  const [loading, setLoading] = useState(false);

  async function load() {
    const res = await fetch("/api/compliance");
    setItems(await res.json());
  }

  useEffect(() => { load(); }, []);

  async function regenerate() {
    setLoading(true);
    try {
      await fetch("/api/compliance", { method: "POST" });
      await load();
    } finally {
      setLoading(false);
    }
  }

  async function markComplete(id: string) {
    await fetch(`/api/compliance/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "complete" }),
    });
    load();
  }

  const pending = items.filter(i => i.status === "pending");
  const overdue = items.filter(i => i.status === "overdue");
  const complete = items.filter(i => i.status === "complete");

  return (
    <AppShell>
      <div style={{ maxWidth: 900 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700 }}>Compliance Center</h1>
            <p style={{ color: "var(--muted)", marginTop: 4 }}>
              {overdue.length > 0 && <span style={{ color: "var(--danger)" }}>{overdue.length} overdue · </span>}
              {pending.length} pending · {complete.length} complete
            </p>
          </div>
          <button className="btn-ghost" onClick={regenerate} disabled={loading}
            style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            {loading ? "Generating…" : "Re-analyze with AI"}
          </button>
        </div>

        {items.length === 0 && (
          <div className="card" style={{ textAlign: "center", padding: 60 }}>
            <p style={{ color: "var(--muted)", marginBottom: 16 }}>
              No compliance items yet. Click &quot;Re-analyze with AI&quot; to generate requirements based on your business profile.
            </p>
            <button className="btn-primary" onClick={regenerate} disabled={loading}>
              Generate Compliance Checklist
            </button>
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {items.map(item => (
            <div key={item.id} className="card" style={{
              padding: "16px 20px",
              borderLeft: `3px solid ${item.status === "overdue" ? "var(--danger)"
                : item.status === "complete" ? "var(--success)"
                : item.status === "pending" ? "var(--warning)" : "var(--card-border)"}`,
              opacity: item.status === "complete" ? 0.6 : 1,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 4 }}>
                    <span style={{ fontWeight: 600 }}>{item.title}</span>
                    <span className={`badge ${CATEGORY_COLORS[item.category] || "badge-gray"}`}>{item.category}</span>
                    <span className={`badge ${STATUS_COLORS[item.status] || "badge-gray"}`}>{item.status.replace("_", " ")}</span>
                  </div>
                  {item.description && <p style={{ color: "var(--muted)", fontSize: 13, marginBottom: 6 }}>{item.description}</p>}
                  <div style={{ display: "flex", gap: 16, fontSize: 12, color: "var(--muted)" }}>
                    {item.agency && <span>Agency: <strong style={{ color: "var(--foreground)" }}>{item.agency}</strong></span>}
                    {item.formNumber && <span>Form: <strong style={{ color: "var(--foreground)", fontFamily: "monospace" }}>{item.formNumber}</strong></span>}
                    {item.dueDate && <span>Due: <strong style={{ color: item.status === "overdue" ? "var(--danger)" : "var(--foreground)" }}>{item.dueDate}</strong></span>}
                  </div>
                  {item.notes && <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 6, fontStyle: "italic" }}>{item.notes}</p>}
                </div>
                {item.status !== "complete" && (
                  <button className="btn-ghost" style={{ padding: "4px 10px", fontSize: 12, display: "flex", alignItems: "center", gap: 4, marginLeft: 12, flexShrink: 0 }}
                    onClick={() => markComplete(item.id)}>
                    <CheckCircle size={12} /> Done
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
