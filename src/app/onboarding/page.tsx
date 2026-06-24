"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, ArrowRight, ArrowLeft, Sparkles } from "lucide-react";

const STEPS = [
  {
    id: "basics",
    title: "Tell us about your business",
    subtitle: "We'll use this to personalize your experience and generate compliance requirements.",
  },
  {
    id: "details",
    title: "Business details",
    subtitle: "Help us understand your structure and location.",
  },
  {
    id: "team",
    title: "Your team",
    subtitle: "How many people are (or will be) working with you?",
  },
];

const INDUSTRIES = [
  "Technology", "Retail", "Food & Beverage", "Healthcare", "Construction",
  "Professional Services", "Manufacturing", "Real Estate", "Transportation",
  "Education", "Finance", "Entertainment", "Other",
];

const ENTITY_TYPES = [
  "Sole Proprietorship", "LLC", "S-Corporation", "C-Corporation", "Partnership", "Nonprofit",
];

const STAGES = [
  { value: "idea", label: "Idea Stage", desc: "Haven't launched yet" },
  { value: "startup", label: "Startup", desc: "Recently launched, early customers" },
  { value: "growth", label: "Growth", desc: "Growing revenue and team" },
  { value: "established", label: "Established", desc: "Stable, mature operations" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    industry: "",
    stage: "",
    description: "",
    entityType: "",
    state: "",
    country: "US",
    email: "",
    phone: "",
    headcount: "1",
  });

  function update(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function finish() {
    setLoading(true);
    try {
      await fetch("/api/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, headcount: parseInt(form.headcount) || 1, onboarded: true }),
      });
      // Generate compliance items in background
      fetch("/api/compliance", { method: "POST" });
      router.push("/dashboard");
    } finally {
      setLoading(false);
    }
  }

  const canNext = [
    form.industry && form.stage,
    form.entityType && form.state,
    true,
  ][step];

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--background)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "40px 20px",
    }}>
      <div style={{ width: "100%", maxWidth: 560 }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 14,
            background: "var(--accent)", display: "flex",
            alignItems: "center", justifyContent: "center",
            margin: "0 auto 16px",
          }}>
            <Building2 size={28} color="white" />
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 6 }}>
            Welcome to Business Suite
          </h1>
          <p style={{ color: "var(--muted)" }}>
            Answer a few questions and your AI-powered business platform is ready.
          </p>
        </div>

        {/* Progress */}
        <div style={{ display: "flex", gap: 6, marginBottom: 32 }}>
          {STEPS.map((s, i) => (
            <div key={s.id} style={{
              flex: 1, height: 3, borderRadius: 2,
              background: i <= step ? "var(--accent)" : "var(--card-border)",
              transition: "background 0.3s",
            }} />
          ))}
        </div>

        {/* Card */}
        <div className="card" style={{ padding: 32 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>
            {STEPS[step].title}
          </h2>
          <p style={{ color: "var(--muted)", marginBottom: 28 }}>
            {STEPS[step].subtitle}
          </p>

          {step === 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div>
                <label style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>
                  Business name <span style={{ color: "var(--muted)" }}>(optional — you can add it later)</span>
                </label>
                <input
                  placeholder="e.g. Acme Corp, or leave blank"
                  value={form.name}
                  onChange={(e) => update("name", e.target.value)}
                />
              </div>
              <div>
                <label style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>
                  Industry <span style={{ color: "var(--danger)" }}>*</span>
                </label>
                <select value={form.industry} onChange={(e) => update("industry", e.target.value)}>
                  <option value="">Select industry…</option>
                  {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: "block", marginBottom: 10, fontWeight: 500 }}>
                  Business stage <span style={{ color: "var(--danger)" }}>*</span>
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  {STAGES.map((s) => (
                    <button key={s.value} onClick={() => update("stage", s.value)} style={{
                      padding: "12px 14px", borderRadius: 8, textAlign: "left",
                      border: `2px solid ${form.stage === s.value ? "var(--accent)" : "var(--card-border)"}`,
                      background: form.stage === s.value ? "rgba(99,102,241,0.1)" : "transparent",
                      color: "var(--foreground)",
                    }}>
                      <div style={{ fontWeight: 600, marginBottom: 2 }}>{s.label}</div>
                      <div style={{ color: "var(--muted)", fontSize: 12 }}>{s.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>
                  What does your business do?
                </label>
                <textarea
                  placeholder="Brief description of your products or services…"
                  rows={3}
                  value={form.description}
                  onChange={(e) => update("description", e.target.value)}
                />
              </div>
            </div>
          )}

          {step === 1 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div>
                <label style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>
                  Entity type <span style={{ color: "var(--danger)" }}>*</span>
                </label>
                <select value={form.entityType} onChange={(e) => update("entityType", e.target.value)}>
                  <option value="">Select entity type…</option>
                  {ENTITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                {!form.entityType && (
                  <p style={{ marginTop: 6, fontSize: 12, color: "var(--muted)" }}>
                    Not sure? Our AI can help you choose after setup.
                  </p>
                )}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div>
                  <label style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>
                    State <span style={{ color: "var(--danger)" }}>*</span>
                  </label>
                  <input
                    placeholder="e.g. CA, TX, NY"
                    maxLength={2}
                    value={form.state}
                    onChange={(e) => update("state", e.target.value.toUpperCase())}
                  />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>Country</label>
                  <input value={form.country} onChange={(e) => update("country", e.target.value)} />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div>
                  <label style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>Email</label>
                  <input
                    type="email"
                    placeholder="contact@yourbiz.com"
                    value={form.email}
                    onChange={(e) => update("email", e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>Phone</label>
                  <input
                    placeholder="(555) 000-0000"
                    value={form.phone}
                    onChange={(e) => update("phone", e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div>
                <label style={{ display: "block", marginBottom: 6, fontWeight: 500 }}>
                  Number of employees (including yourself)
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.headcount}
                  onChange={(e) => update("headcount", e.target.value)}
                />
              </div>
              <div className="card" style={{
                background: "rgba(99,102,241,0.08)",
                border: "1px solid rgba(99,102,241,0.2)",
                padding: 16,
              }}>
                <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <Sparkles size={16} color="var(--accent)" style={{ marginTop: 2 }} />
                  <div>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>AI will handle the rest</div>
                    <div style={{ color: "var(--muted)", fontSize: 13 }}>
                      Once you finish, the AI will generate your compliance checklist,
                      flag missing information, and guide you through every next step —
                      from EIN registration to payroll setup.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Nav */}
          <div style={{
            display: "flex", justifyContent: "space-between",
            alignItems: "center", marginTop: 32,
          }}>
            {step > 0 ? (
              <button className="btn-ghost" onClick={() => setStep(step - 1)}
                style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <ArrowLeft size={14} /> Back
              </button>
            ) : <div />}
            {step < STEPS.length - 1 ? (
              <button
                className="btn-primary"
                disabled={!canNext}
                onClick={() => setStep(step + 1)}
                style={{ display: "flex", alignItems: "center", gap: 6, opacity: canNext ? 1 : 0.4 }}
              >
                Continue <ArrowRight size={14} />
              </button>
            ) : (
              <button
                className="btn-primary"
                onClick={finish}
                disabled={loading}
                style={{ display: "flex", alignItems: "center", gap: 6 }}
              >
                {loading ? "Setting up…" : "Launch my suite"} <Sparkles size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
