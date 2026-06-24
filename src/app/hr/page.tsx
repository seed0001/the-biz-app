"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { Plus, X } from "lucide-react";

type Employee = {
  id: string; firstName: string; lastName: string; email: string;
  title?: string; type: string; status: string; startDate?: string;
  salary?: number; payRate?: number; payType: string;
  department?: { name: string };
};

export default function HRPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", title: "",
    type: "fulltime", payType: "salary", salary: "", payRate: "", startDate: "",
  });

  async function load() {
    const res = await fetch("/api/employees");
    setEmployees(await res.json());
  }

  useEffect(() => { load(); }, []);

  async function save() {
    await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        salary: form.salary ? parseFloat(form.salary) : null,
        payRate: form.payRate ? parseFloat(form.payRate) : null,
      }),
    });
    setShowForm(false);
    setForm({ firstName: "", lastName: "", email: "", title: "", type: "fulltime", payType: "salary", salary: "", payRate: "", startDate: "" });
    load();
  }

  async function terminate(id: string) {
    await fetch(`/api/employees/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "terminated" }),
    });
    load();
  }

  const statusColor = (s: string) => s === "active" ? "badge-green" : s === "inactive" ? "badge-yellow" : "badge-red";

  return (
    <AppShell>
      <div style={{ maxWidth: 1000 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700 }}>Human Resources</h1>
            <p style={{ color: "var(--muted)", marginTop: 4 }}>{employees.filter(e => e.status === "active").length} active employees</p>
          </div>
          <button className="btn-primary" onClick={() => setShowForm(true)}
            style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Plus size={14} /> Add Employee
          </button>
        </div>

        {showForm && (
          <div style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)",
            display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50,
          }}>
            <div className="card" style={{ width: 520, padding: 28, position: "relative" }}>
              <button onClick={() => setShowForm(false)} style={{
                position: "absolute", top: 16, right: 16,
                background: "transparent", color: "var(--muted)",
              }}>
                <X size={18} />
              </button>
              <h2 style={{ fontWeight: 700, marginBottom: 20 }}>Add Employee</h2>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div>
                  <label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>First Name</label>
                  <input value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Last Name</label>
                  <input value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} />
                </div>
                <div style={{ gridColumn: "span 2" }}>
                  <label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Email</label>
                  <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Title</label>
                  <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Type</label>
                  <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                    <option value="fulltime">Full-time</option>
                    <option value="parttime">Part-time</option>
                    <option value="contractor">Contractor</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Pay Type</label>
                  <select value={form.payType} onChange={e => setForm(f => ({ ...f, payType: e.target.value }))}>
                    <option value="salary">Salary</option>
                    <option value="hourly">Hourly</option>
                  </select>
                </div>
                {form.payType === "salary" ? (
                  <div>
                    <label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Annual Salary ($)</label>
                    <input type="number" value={form.salary} onChange={e => setForm(f => ({ ...f, salary: e.target.value }))} />
                  </div>
                ) : (
                  <div>
                    <label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Hourly Rate ($)</label>
                    <input type="number" value={form.payRate} onChange={e => setForm(f => ({ ...f, payRate: e.target.value }))} />
                  </div>
                )}
                <div>
                  <label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Start Date</label>
                  <input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} />
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 20, justifyContent: "flex-end" }}>
                <button className="btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
                <button className="btn-primary" onClick={save} disabled={!form.firstName || !form.email}>Save Employee</button>
              </div>
            </div>
          </div>
        )}

        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Title</th>
                <th>Type</th>
                <th>Pay</th>
                <th>Status</th>
                <th>Start Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {employees.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: "center", color: "var(--muted)", padding: 40 }}>
                  No employees yet. Add your first team member.
                </td></tr>
              )}
              {employees.map(emp => (
                <tr key={emp.id}>
                  <td>
                    <div style={{ fontWeight: 500 }}>{emp.firstName} {emp.lastName}</div>
                    <div style={{ color: "var(--muted)", fontSize: 12 }}>{emp.email}</div>
                  </td>
                  <td style={{ color: "var(--muted)" }}>{emp.title || "—"}</td>
                  <td style={{ textTransform: "capitalize" }}>{emp.type}</td>
                  <td>
                    {emp.payType === "salary"
                      ? `$${(emp.salary || 0).toLocaleString()}/yr`
                      : `$${(emp.payRate || 0).toFixed(2)}/hr`}
                  </td>
                  <td><span className={`badge ${statusColor(emp.status)}`}>{emp.status}</span></td>
                  <td style={{ color: "var(--muted)" }}>{emp.startDate || "—"}</td>
                  <td>
                    {emp.status === "active" && (
                      <button className="btn-ghost" style={{ padding: "4px 10px", fontSize: 12 }}
                        onClick={() => terminate(emp.id)}>
                        Terminate
                      </button>
                    )}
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
