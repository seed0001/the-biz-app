"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { Plus, X } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

type Invoice = { id: string; number: string; status: string; issueDate: string; dueDate: string; total: number; customer?: { name: string } };
type Expense = { id: string; category: string; description: string; amount: number; date: string };

const STATUS_COLORS: Record<string, string> = {
  draft: "badge-gray", sent: "badge-blue", paid: "badge-green",
  overdue: "badge-red", cancelled: "badge-gray",
};

export default function FinancePage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [tab, setTab] = useState<"invoices" | "expenses">("invoices");
  const [showInvoice, setShowInvoice] = useState(false);
  const [showExpense, setShowExpense] = useState(false);
  const [customers, setCustomers] = useState<{ id: string; name: string }[]>([]);
  const today = new Date().toISOString().slice(0, 10);
  const dueDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const [invForm, setInvForm] = useState({ customerId: "", issueDate: today, dueDate, subtotal: "", tax: "0", notes: "" });
  const [expForm, setExpForm] = useState({ category: "", description: "", amount: "", date: today });

  async function load() {
    const [inv, exp, cust] = await Promise.all([
      fetch("/api/invoices").then(r => r.json()),
      fetch("/api/expenses").then(r => r.json()),
      fetch("/api/customers").then(r => r.json()),
    ]);
    setInvoices(inv);
    setExpenses(exp);
    setCustomers(cust);
  }

  useEffect(() => { load(); }, []);

  async function saveInvoice() {
    const sub = parseFloat(invForm.subtotal) || 0;
    const tax = parseFloat(invForm.tax) || 0;
    await fetch("/api/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...invForm, customerId: invForm.customerId || null, subtotal: sub, tax, total: sub + tax }),
    });
    setShowInvoice(false);
    load();
  }

  async function saveExpense() {
    await fetch("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...expForm, amount: parseFloat(expForm.amount) || 0 }),
    });
    setShowExpense(false);
    load();
  }

  const totalRevenue = invoices.filter(i => i.status === "paid").reduce((s, i) => s + i.total, 0);
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const outstanding = invoices.filter(i => ["sent", "overdue"].includes(i.status)).reduce((s, i) => s + i.total, 0);

  return (
    <AppShell>
      <div style={{ maxWidth: 1100 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>Finance</h1>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn-ghost" onClick={() => setShowExpense(true)} style={{ display: "flex", alignItems: "center", gap: 6 }}><Plus size={14} /> Expense</button>
            <button className="btn-primary" onClick={() => setShowInvoice(true)} style={{ display: "flex", alignItems: "center", gap: 6 }}><Plus size={14} /> Invoice</button>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 24 }}>
          {[
            ["Revenue (Paid)", totalRevenue, "var(--success)"],
            ["Outstanding", outstanding, "var(--warning)"],
            ["Total Expenses", totalExpenses, "var(--danger)"],
          ].map(([label, val, color]) => (
            <div key={String(label)} className="card">
              <div style={{ color: "var(--muted)", fontSize: 12, marginBottom: 4 }}>{label}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: String(color) }}>{formatCurrency(Number(val))}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", gap: 4, marginBottom: 20, borderBottom: "1px solid var(--card-border)" }}>
          {(["invoices", "expenses"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              background: "transparent", color: tab === t ? "var(--accent)" : "var(--muted)",
              borderBottom: tab === t ? "2px solid var(--accent)" : "2px solid transparent",
              borderRadius: 0, padding: "8px 16px", fontWeight: tab === t ? 600 : 400, textTransform: "capitalize",
            }}>{t}</button>
          ))}
        </div>

        {showInvoice && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
            <div className="card" style={{ width: 460, padding: 28, position: "relative" }}>
              <button onClick={() => setShowInvoice(false)} style={{ position: "absolute", top: 16, right: 16, background: "transparent", color: "var(--muted)" }}><X size={18} /></button>
              <h2 style={{ fontWeight: 700, marginBottom: 20 }}>New Invoice</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Customer</label>
                  <select value={invForm.customerId} onChange={e => setInvForm(f => ({ ...f, customerId: e.target.value }))}>
                    <option value="">No customer</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Issue Date</label><input type="date" value={invForm.issueDate} onChange={e => setInvForm(f => ({ ...f, issueDate: e.target.value }))} /></div>
                  <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Due Date</label><input type="date" value={invForm.dueDate} onChange={e => setInvForm(f => ({ ...f, dueDate: e.target.value }))} /></div>
                  <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Subtotal ($)</label><input type="number" value={invForm.subtotal} onChange={e => setInvForm(f => ({ ...f, subtotal: e.target.value }))} /></div>
                  <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Tax ($)</label><input type="number" value={invForm.tax} onChange={e => setInvForm(f => ({ ...f, tax: e.target.value }))} /></div>
                </div>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Notes</label><textarea rows={2} value={invForm.notes} onChange={e => setInvForm(f => ({ ...f, notes: e.target.value }))} /></div>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 20, justifyContent: "flex-end" }}>
                <button className="btn-ghost" onClick={() => setShowInvoice(false)}>Cancel</button>
                <button className="btn-primary" onClick={saveInvoice}>Create Invoice</button>
              </div>
            </div>
          </div>
        )}

        {showExpense && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
            <div className="card" style={{ width: 420, padding: 28, position: "relative" }}>
              <button onClick={() => setShowExpense(false)} style={{ position: "absolute", top: 16, right: 16, background: "transparent", color: "var(--muted)" }}><X size={18} /></button>
              <h2 style={{ fontWeight: 700, marginBottom: 20 }}>Log Expense</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Category</label>
                  <select value={expForm.category} onChange={e => setExpForm(f => ({ ...f, category: e.target.value }))}>
                    <option value="">Select…</option>
                    {["Office", "Software", "Marketing", "Travel", "Payroll", "Rent", "Utilities", "Equipment", "Professional Services", "Other"].map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Description</label><input value={expForm.description} onChange={e => setExpForm(f => ({ ...f, description: e.target.value }))} /></div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Amount ($)</label><input type="number" value={expForm.amount} onChange={e => setExpForm(f => ({ ...f, amount: e.target.value }))} /></div>
                  <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Date</label><input type="date" value={expForm.date} onChange={e => setExpForm(f => ({ ...f, date: e.target.value }))} /></div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 20, justifyContent: "flex-end" }}>
                <button className="btn-ghost" onClick={() => setShowExpense(false)}>Cancel</button>
                <button className="btn-primary" onClick={saveExpense} disabled={!expForm.amount}>Save Expense</button>
              </div>
            </div>
          </div>
        )}

        {tab === "invoices" && (
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <table>
              <thead><tr><th>#</th><th>Customer</th><th>Issued</th><th>Due</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {invoices.length === 0 && <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--muted)", padding: 40 }}>No invoices yet.</td></tr>}
                {invoices.map(inv => (
                  <tr key={inv.id}>
                    <td style={{ fontFamily: "monospace", fontSize: 12 }}>{inv.number}</td>
                    <td>{inv.customer?.name || "—"}</td>
                    <td style={{ color: "var(--muted)" }}>{inv.issueDate}</td>
                    <td style={{ color: inv.status === "overdue" ? "var(--danger)" : "var(--muted)" }}>{inv.dueDate}</td>
                    <td style={{ fontWeight: 600 }}>{formatCurrency(inv.total)}</td>
                    <td><span className={`badge ${STATUS_COLORS[inv.status]}`}>{inv.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "expenses" && (
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <table>
              <thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Amount</th></tr></thead>
              <tbody>
                {expenses.length === 0 && <tr><td colSpan={4} style={{ textAlign: "center", color: "var(--muted)", padding: 40 }}>No expenses logged yet.</td></tr>}
                {expenses.map(e => (
                  <tr key={e.id}>
                    <td style={{ color: "var(--muted)" }}>{e.date}</td>
                    <td><span className="badge badge-blue">{e.category}</span></td>
                    <td>{e.description}</td>
                    <td style={{ fontWeight: 600 }}>{formatCurrency(e.amount)}</td>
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
