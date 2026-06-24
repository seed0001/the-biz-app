"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { Plus, X } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

type Customer = { id: string; name: string; email?: string; phone?: string; company?: string };
type Deal = { id: string; title: string; value: number; stage: string; probability: number; closeDate?: string; customer?: Customer };

const STAGES = ["lead", "qualified", "proposal", "negotiation", "closed_won", "closed_lost"];
const STAGE_COLORS: Record<string, string> = {
  lead: "badge-gray", qualified: "badge-blue", proposal: "badge-yellow",
  negotiation: "badge-yellow", closed_won: "badge-green", closed_lost: "badge-red",
};

export default function CRMPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [tab, setTab] = useState<"deals" | "customers">("deals");
  const [showDeal, setShowDeal] = useState(false);
  const [showCustomer, setShowCustomer] = useState(false);
  const [dealForm, setDealForm] = useState({ title: "", value: "", stage: "lead", probability: "10", customerId: "", closeDate: "" });
  const [custForm, setCustForm] = useState({ name: "", email: "", phone: "", company: "" });

  async function load() {
    const [d, c] = await Promise.all([fetch("/api/deals").then(r => r.json()), fetch("/api/customers").then(r => r.json())]);
    setDeals(d);
    setCustomers(c);
  }

  useEffect(() => { load(); }, []);

  async function saveDeal() {
    await fetch("/api/deals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...dealForm, value: parseFloat(dealForm.value) || 0, probability: parseInt(dealForm.probability) || 0, customerId: dealForm.customerId || null }),
    });
    setShowDeal(false);
    load();
  }

  async function saveCustomer() {
    await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(custForm),
    });
    setShowCustomer(false);
    load();
  }

  const pipeline = STAGES.filter(s => !["closed_won","closed_lost"].includes(s));
  const pipelineValue = deals.filter(d => !["closed_won","closed_lost"].includes(d.stage)).reduce((s, d) => s + d.value, 0);
  const wonValue = deals.filter(d => d.stage === "closed_won").reduce((s, d) => s + d.value, 0);

  return (
    <AppShell>
      <div style={{ maxWidth: 1100 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700 }}>CRM</h1>
            <p style={{ color: "var(--muted)", marginTop: 4 }}>
              Pipeline: {formatCurrency(pipelineValue)} · Won: {formatCurrency(wonValue)}
            </p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn-ghost" onClick={() => setShowCustomer(true)} style={{ display: "flex", alignItems: "center", gap: 6 }}><Plus size={14} /> Customer</button>
            <button className="btn-primary" onClick={() => setShowDeal(true)} style={{ display: "flex", alignItems: "center", gap: 6 }}><Plus size={14} /> Deal</button>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 4, marginBottom: 20, borderBottom: "1px solid var(--card-border)", paddingBottom: 0 }}>
          {(["deals", "customers"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              background: "transparent", color: tab === t ? "var(--accent)" : "var(--muted)",
              borderBottom: tab === t ? "2px solid var(--accent)" : "2px solid transparent",
              borderRadius: 0, padding: "8px 16px", fontWeight: tab === t ? 600 : 400, textTransform: "capitalize",
            }}>{t}</button>
          ))}
        </div>

        {/* Modals */}
        {showDeal && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
            <div className="card" style={{ width: 460, padding: 28, position: "relative" }}>
              <button onClick={() => setShowDeal(false)} style={{ position: "absolute", top: 16, right: 16, background: "transparent", color: "var(--muted)" }}><X size={18} /></button>
              <h2 style={{ fontWeight: 700, marginBottom: 20 }}>New Deal</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Deal Title</label><input value={dealForm.title} onChange={e => setDealForm(f => ({ ...f, title: e.target.value }))} /></div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Value ($)</label><input type="number" value={dealForm.value} onChange={e => setDealForm(f => ({ ...f, value: e.target.value }))} /></div>
                  <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Probability (%)</label><input type="number" min={0} max={100} value={dealForm.probability} onChange={e => setDealForm(f => ({ ...f, probability: e.target.value }))} /></div>
                </div>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Stage</label>
                  <select value={dealForm.stage} onChange={e => setDealForm(f => ({ ...f, stage: e.target.value }))}>
                    {STAGES.map(s => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                  </select>
                </div>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Customer</label>
                  <select value={dealForm.customerId} onChange={e => setDealForm(f => ({ ...f, customerId: e.target.value }))}>
                    <option value="">None</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Expected Close</label><input type="date" value={dealForm.closeDate} onChange={e => setDealForm(f => ({ ...f, closeDate: e.target.value }))} /></div>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 20, justifyContent: "flex-end" }}>
                <button className="btn-ghost" onClick={() => setShowDeal(false)}>Cancel</button>
                <button className="btn-primary" onClick={saveDeal} disabled={!dealForm.title}>Save Deal</button>
              </div>
            </div>
          </div>
        )}

        {showCustomer && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
            <div className="card" style={{ width: 420, padding: 28, position: "relative" }}>
              <button onClick={() => setShowCustomer(false)} style={{ position: "absolute", top: 16, right: 16, background: "transparent", color: "var(--muted)" }}><X size={18} /></button>
              <h2 style={{ fontWeight: 700, marginBottom: 20 }}>New Customer</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Name</label><input value={custForm.name} onChange={e => setCustForm(f => ({ ...f, name: e.target.value }))} /></div>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Company</label><input value={custForm.company} onChange={e => setCustForm(f => ({ ...f, company: e.target.value }))} /></div>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Email</label><input type="email" value={custForm.email} onChange={e => setCustForm(f => ({ ...f, email: e.target.value }))} /></div>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Phone</label><input value={custForm.phone} onChange={e => setCustForm(f => ({ ...f, phone: e.target.value }))} /></div>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 20, justifyContent: "flex-end" }}>
                <button className="btn-ghost" onClick={() => setShowCustomer(false)}>Cancel</button>
                <button className="btn-primary" onClick={saveCustomer} disabled={!custForm.name}>Save Customer</button>
              </div>
            </div>
          </div>
        )}

        {tab === "deals" && (
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <table>
              <thead><tr><th>Deal</th><th>Customer</th><th>Value</th><th>Stage</th><th>Probability</th><th>Close Date</th></tr></thead>
              <tbody>
                {deals.length === 0 && <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--muted)", padding: 40 }}>No deals yet.</td></tr>}
                {deals.map(d => (
                  <tr key={d.id}>
                    <td style={{ fontWeight: 500 }}>{d.title}</td>
                    <td style={{ color: "var(--muted)" }}>{d.customer?.name || "—"}</td>
                    <td style={{ fontWeight: 600 }}>{formatCurrency(d.value)}</td>
                    <td><span className={`badge ${STAGE_COLORS[d.stage]}`}>{d.stage.replace(/_/g, " ")}</span></td>
                    <td>{d.probability}%</td>
                    <td style={{ color: "var(--muted)" }}>{d.closeDate || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "customers" && (
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <table>
              <thead><tr><th>Name</th><th>Company</th><th>Email</th><th>Phone</th></tr></thead>
              <tbody>
                {customers.length === 0 && <tr><td colSpan={4} style={{ textAlign: "center", color: "var(--muted)", padding: 40 }}>No customers yet.</td></tr>}
                {customers.map(c => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 500 }}>{c.name}</td>
                    <td style={{ color: "var(--muted)" }}>{c.company || "—"}</td>
                    <td style={{ color: "var(--muted)" }}>{c.email || "—"}</td>
                    <td style={{ color: "var(--muted)" }}>{c.phone || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
