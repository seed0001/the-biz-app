"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { Plus, X, AlertTriangle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

type Product = {
  id: string; name: string; sku?: string; category?: string;
  price: number; cost: number; stock: number; minStock: number; unit?: string; active: boolean;
  supplier?: { name: string };
};

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", sku: "", category: "", price: "", cost: "", stock: "0", minStock: "5", unit: "" });

  async function load() {
    const res = await fetch("/api/products");
    setProducts(await res.json());
  }

  useEffect(() => { load(); }, []);

  async function save() {
    await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        price: parseFloat(form.price) || 0,
        cost: parseFloat(form.cost) || 0,
        stock: parseInt(form.stock) || 0,
        minStock: parseInt(form.minStock) || 5,
      }),
    });
    setShowForm(false);
    setForm({ name: "", sku: "", category: "", price: "", cost: "", stock: "0", minStock: "5", unit: "" });
    load();
  }

  async function updateStock(id: string, delta: number, current: number) {
    await fetch(`/api/products/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stock: Math.max(0, current + delta) }),
    });
    load();
  }

  const lowStock = products.filter(p => p.stock <= p.minStock && p.active);

  return (
    <AppShell>
      <div style={{ maxWidth: 1100 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700 }}>Inventory</h1>
            <p style={{ color: "var(--muted)", marginTop: 4 }}>{products.length} products · {lowStock.length} low stock</p>
          </div>
          <button className="btn-primary" onClick={() => setShowForm(true)} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Plus size={14} /> Add Product
          </button>
        </div>

        {lowStock.length > 0 && (
          <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 10, padding: "12px 16px", marginBottom: 20, display: "flex", gap: 10, alignItems: "center" }}>
            <AlertTriangle size={15} color="var(--danger)" />
            <span><strong>{lowStock.length} product{lowStock.length > 1 ? "s" : ""}</strong> at or below reorder threshold: {lowStock.map(p => p.name).join(", ")}</span>
          </div>
        )}

        {showForm && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
            <div className="card" style={{ width: 500, padding: 28, position: "relative" }}>
              <button onClick={() => setShowForm(false)} style={{ position: "absolute", top: 16, right: 16, background: "transparent", color: "var(--muted)" }}><X size={18} /></button>
              <h2 style={{ fontWeight: 700, marginBottom: 20 }}>Add Product</h2>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div style={{ gridColumn: "span 2" }}>
                  <label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Product Name</label>
                  <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>SKU</label><input value={form.sku} onChange={e => setForm(f => ({ ...f, sku: e.target.value }))} /></div>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Category</label><input value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} /></div>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Sale Price ($)</label><input type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} /></div>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Cost ($)</label><input type="number" value={form.cost} onChange={e => setForm(f => ({ ...f, cost: e.target.value }))} /></div>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Initial Stock</label><input type="number" value={form.stock} onChange={e => setForm(f => ({ ...f, stock: e.target.value }))} /></div>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Reorder At</label><input type="number" value={form.minStock} onChange={e => setForm(f => ({ ...f, minStock: e.target.value }))} /></div>
                <div><label style={{ display: "block", marginBottom: 5, fontSize: 13 }}>Unit</label><input placeholder="e.g. pcs, kg, box" value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} /></div>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 20, justifyContent: "flex-end" }}>
                <button className="btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
                <button className="btn-primary" onClick={save} disabled={!form.name}>Save Product</button>
              </div>
            </div>
          </div>
        )}

        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Price</th>
                <th>Cost</th>
                <th>Margin</th>
                <th>Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.length === 0 && (
                <tr><td colSpan={8} style={{ textAlign: "center", color: "var(--muted)", padding: 40 }}>No products yet.</td></tr>
              )}
              {products.map(p => {
                const margin = p.price > 0 ? ((p.price - p.cost) / p.price * 100).toFixed(0) : "0";
                const low = p.stock <= p.minStock;
                return (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 500 }}>{p.name}</td>
                    <td style={{ color: "var(--muted)", fontFamily: "monospace", fontSize: 12 }}>{p.sku || "—"}</td>
                    <td style={{ color: "var(--muted)" }}>{p.category || "—"}</td>
                    <td>{formatCurrency(p.price)}</td>
                    <td style={{ color: "var(--muted)" }}>{formatCurrency(p.cost)}</td>
                    <td><span className={`badge ${parseFloat(margin) > 30 ? "badge-green" : parseFloat(margin) > 10 ? "badge-yellow" : "badge-red"}`}>{margin}%</span></td>
                    <td>
                      <span style={{ color: low ? "var(--danger)" : "var(--foreground)", fontWeight: low ? 700 : 400 }}>
                        {p.stock} {p.unit || ""}
                      </span>
                      {low && <span style={{ color: "var(--danger)", fontSize: 11, marginLeft: 4 }}>▲ low</span>}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 4 }}>
                        <button className="btn-ghost" style={{ padding: "2px 8px" }} onClick={() => updateStock(p.id, -1, p.stock)}>−</button>
                        <button className="btn-ghost" style={{ padding: "2px 8px" }} onClick={() => updateStock(p.id, 1, p.stock)}>+</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
