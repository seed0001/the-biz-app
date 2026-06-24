"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { Play, X } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

type PayStub = { id: string; grossPay: number; netPay: number; federalTax: number; stateTax: number; socialSec: number; medicare: number; employee: { firstName: string; lastName: string } };
type PayRun = { id: string; period: string; payDate: string; status: string; totalGross: number; totalNet: number; totalTax: number; stubs: PayStub[] };

export default function PayrollPage() {
  const [payRuns, setPayRuns] = useState<PayRun[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<PayRun | null>(null);
  const [loading, setLoading] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({ period: "", startDate: "", endDate: "", payDate: today });

  async function load() {
    const res = await fetch("/api/payroll");
    setPayRuns(await res.json());
  }

  useEffect(() => { load(); }, []);

  async function run() {
    setLoading(true);
    try {
      await fetch("/api/payroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      setShowForm(false);
      load();
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell>
      <div style={{ maxWidth: 1000 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700 }}>Payroll</h1>
            <p style={{ color: "var(--muted)", marginTop: 4 }}>{payRuns.length} pay runs total</p>
          </div>
          <button className="btn-primary" onClick={() => setShowForm(true)}
            style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Play size={14} /> Run Payroll
          </button>
        </div>

        {showForm && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
            <div className="card" style={{ width: 420, padding: 28, position: "relative" }}>
              <button onClick={() => setShowForm(false)} style={{ position: "absolute", top: 16, right: 16, background: "transparent", color: "var(--muted)" }}><X size={18} /></button>
              <h2 style={{ fontWeight: 700, marginBottom: 20 }}>New Pay Run</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div>
                  <label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Period (e.g. 2024-01)</label>
                  <input placeholder="2024-01" value={form.period} onChange={e => setForm(f => ({ ...f, period: e.target.value }))} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Start Date</label>
                    <input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} />
                  </div>
                  <div>
                    <label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>End Date</label>
                    <input type="date" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Pay Date</label>
                  <input type="date" value={form.payDate} onChange={e => setForm(f => ({ ...f, payDate: e.target.value }))} />
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 20, justifyContent: "flex-end" }}>
                <button className="btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
                <button className="btn-primary" onClick={run} disabled={loading || !form.period}>
                  {loading ? "Processing…" : "Run Payroll"}
                </button>
              </div>
            </div>
          </div>
        )}

        {selected && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50, overflow: "auto" }}>
            <div className="card" style={{ width: 600, padding: 28, position: "relative", maxHeight: "90vh", overflowY: "auto" }}>
              <button onClick={() => setSelected(null)} style={{ position: "absolute", top: 16, right: 16, background: "transparent", color: "var(--muted)" }}><X size={18} /></button>
              <h2 style={{ fontWeight: 700, marginBottom: 4 }}>Pay Run — {selected.period}</h2>
              <p style={{ color: "var(--muted)", marginBottom: 20 }}>Pay date: {selected.payDate}</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 24 }}>
                {[["Gross", selected.totalGross], ["Taxes", selected.totalTax], ["Net", selected.totalNet]].map(([l, v]) => (
                  <div key={String(l)} className="card" style={{ padding: 14 }}>
                    <div style={{ color: "var(--muted)", fontSize: 12 }}>{l}</div>
                    <div style={{ fontWeight: 700, fontSize: 18 }}>{formatCurrency(Number(v))}</div>
                  </div>
                ))}
              </div>
              <table>
                <thead><tr><th>Employee</th><th>Gross</th><th>Fed Tax</th><th>SS + Med</th><th>Net</th></tr></thead>
                <tbody>
                  {selected.stubs.map(s => (
                    <tr key={s.id}>
                      <td>{s.employee.firstName} {s.employee.lastName}</td>
                      <td>{formatCurrency(s.grossPay)}</td>
                      <td>{formatCurrency(s.federalTax + s.stateTax)}</td>
                      <td>{formatCurrency(s.socialSec + s.medicare)}</td>
                      <td style={{ fontWeight: 600 }}>{formatCurrency(s.netPay)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <table>
            <thead>
              <tr>
                <th>Period</th>
                <th>Pay Date</th>
                <th>Employees</th>
                <th>Gross</th>
                <th>Net</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {payRuns.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: "center", color: "var(--muted)", padding: 40 }}>
                  No pay runs yet. Run your first payroll above.
                </td></tr>
              )}
              {payRuns.map(pr => (
                <tr key={pr.id}>
                  <td style={{ fontWeight: 500 }}>{pr.period}</td>
                  <td style={{ color: "var(--muted)" }}>{pr.payDate}</td>
                  <td>{pr.stubs.length}</td>
                  <td>{formatCurrency(pr.totalGross)}</td>
                  <td style={{ fontWeight: 600 }}>{formatCurrency(pr.totalNet)}</td>
                  <td><span className="badge badge-green">{pr.status}</span></td>
                  <td>
                    <button className="btn-ghost" style={{ padding: "4px 10px", fontSize: 12 }} onClick={() => setSelected(pr)}>
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
