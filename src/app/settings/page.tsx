"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import {
  Save, Key, Server, Settings2, Eye, EyeOff,
  CheckCircle2, XCircle, Loader2, RefreshCw, ExternalLink,
} from "lucide-react";

// ── Types ─────────────────────────────────────────────────────────────────────

type Tab = "business" | "providers" | "system";

type ConfigState = {
  openrouter: { apiKey: string; defaultModel: string };
  ollama: { baseUrl: string; defaultModel: string };
  system: { fallbackOrder: string };
};

type TestResult = { ok: boolean; error?: string; label?: string; modelCount?: number; models?: string[] };

// ── Constants ─────────────────────────────────────────────────────────────────

const ENTITY_TYPES = ["Sole Proprietorship","LLC","S-Corporation","C-Corporation","Partnership","Nonprofit"];
const INDUSTRIES = ["Technology","Retail","Food & Beverage","Healthcare","Construction","Professional Services","Manufacturing","Real Estate","Transportation","Education","Finance","Entertainment","Other"];
const STAGES = ["idea","startup","growth","established"];

const EMPTY_CONFIG: ConfigState = {
  openrouter: { apiKey: "", defaultModel: "openai/gpt-4o-mini" },
  ollama:     { baseUrl: "http://localhost:11434", defaultModel: "" },
  system:     { fallbackOrder: "ollama-first" },
};

// ── Sub-components (defined outside page to avoid focus-loss) ─────────────────

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label style={{ display: "block", marginBottom: 5, fontSize: 12, fontWeight: 600, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
      {children}
    </label>
  );
}

function SectionCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="card">
      <div style={{ marginBottom: 20 }}>
        <h3 style={{ fontWeight: 600, fontSize: 15 }}>{title}</h3>
        {subtitle && <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 4 }}>{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

function TestResultBadge({ result }: { result: TestResult | null | "loading" }) {
  if (!result) return null;
  if (result === "loading") {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--muted)" }}>
        <Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> Testing…
      </div>
    );
  }
  if (result.ok) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 4, padding: "10px 14px", borderRadius: 8, background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.25)", fontSize: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--success)", fontWeight: 600 }}>
          <CheckCircle2 size={13} /> Connected
          {result.label && ` — ${result.label}`}
          {result.modelCount !== undefined && ` — ${result.modelCount} model${result.modelCount !== 1 ? "s" : ""} installed`}
        </div>
        {result.models && result.models.length > 0 && (
          <div style={{ color: "var(--muted)", marginTop: 4 }}>
            {result.models.join("  ·  ")}
          </div>
        )}
      </div>
    );
  }
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 14px", borderRadius: 8, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)", fontSize: 12, color: "var(--danger)" }}>
      <XCircle size={13} /> {result.error}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const [tab, setTab] = useState<Tab>("business");

  // Business form
  const [biz, setBiz] = useState<Record<string, string>>({});
  const [bizSaved, setBizSaved] = useState(false);

  // Provider config
  const [cfg, setCfg] = useState<ConfigState>(EMPTY_CONFIG);
  const [cfgMeta, setCfgMeta] = useState<{ apiKeySet: boolean; apiKeyMasked: string; envOverride: boolean }>({ apiKeySet: false, apiKeyMasked: "", envOverride: false });
  const [showKey, setShowKey] = useState(false);
  const [cfgSaved, setCfgSaved] = useState(false);
  const [orTest, setOrTest] = useState<TestResult | "loading" | null>(null);
  const [ollamaTest, setOllamaTest] = useState<TestResult | "loading" | null>(null);

  // Load business
  useEffect(() => {
    fetch("/api/business").then(r => r.json()).then(b => {
      if (b) setBiz({ ...b, headcount: String(b.headcount || "") });
    });
  }, []);

  // Load provider config
  useEffect(() => {
    fetch("/api/config").then(r => r.json()).then(data => {
      setCfg({
        openrouter: { apiKey: "", defaultModel: data.openrouter?.defaultModel || "openai/gpt-4o-mini" },
        ollama:     { baseUrl: data.ollama?.baseUrl || "http://localhost:11434", defaultModel: data.ollama?.defaultModel || "" },
        system:     { fallbackOrder: data.system?.fallbackOrder || "ollama-first" },
      });
      setCfgMeta({
        apiKeySet: data.openrouter?.apiKeySet ?? false,
        apiKeyMasked: data.openrouter?.apiKeyMasked ?? "",
        envOverride: data.envOverrides?.openrouterKey ?? false,
      });
    });
  }, []);

  function updateBiz(field: string, value: string) {
    setBiz(f => ({ ...f, [field]: value }));
  }

  async function saveBiz() {
    await fetch("/api/business", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...biz, headcount: parseInt(biz.headcount) || null }),
    });
    setBizSaved(true);
    setTimeout(() => setBizSaved(false), 2000);
  }

  async function saveCfg() {
    const payload: typeof cfg = JSON.parse(JSON.stringify(cfg));
    // If key field is empty and one was previously set, don't overwrite with blank
    if (!payload.openrouter.apiKey && cfgMeta.apiKeySet) {
      delete (payload.openrouter as Partial<typeof cfg.openrouter>).apiKey;
    }
    await fetch("/api/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    // Reload masked state
    const data = await fetch("/api/config").then(r => r.json()) as { openrouter?: { apiKeySet?: boolean; apiKeyMasked?: string }; envOverrides?: { openrouterKey?: boolean } };
    setCfgMeta({
      apiKeySet: data.openrouter?.apiKeySet ?? false,
      apiKeyMasked: data.openrouter?.apiKeyMasked ?? "",
      envOverride: data.envOverrides?.openrouterKey ?? false,
    });
    if (cfg.openrouter.apiKey) {
      setCfg(c => ({ ...c, openrouter: { ...c.openrouter, apiKey: "" } }));
    }
    setCfgSaved(true);
    setTimeout(() => setCfgSaved(false), 2000);
  }

  async function testProvider(provider: "openrouter" | "ollama") {
    if (provider === "openrouter") setOrTest("loading");
    else setOllamaTest("loading");
    // Save current config first so the test uses the latest key
    await fetch("/api/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cfg),
    });
    const result = await fetch(`/api/config/test?provider=${provider}`).then(r => r.json()) as TestResult;
    if (provider === "openrouter") setOrTest(result);
    else setOllamaTest(result);
  }

  const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: "business", label: "Business",  icon: Settings2 },
    { id: "providers", label: "Providers", icon: Key },
    { id: "system",   label: "System",    icon: Server },
  ];

  return (
    <AppShell>
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      <div style={{ maxWidth: 720 }}>
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>Settings</h1>
          <p style={{ color: "var(--muted)", marginTop: 4 }}>Manage your business profile, AI providers, and API keys.</p>
        </div>

        {/* Tab bar */}
        <div style={{ display: "flex", gap: 4, marginBottom: 28, borderBottom: "1px solid var(--card-border)", paddingBottom: 0 }}>
          {TABS.map(t => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                style={{
                  display: "flex", alignItems: "center", gap: 7,
                  padding: "10px 16px", background: "transparent", border: "none",
                  borderBottom: `2px solid ${active ? "var(--accent)" : "transparent"}`,
                  color: active ? "var(--accent)" : "var(--muted)",
                  fontWeight: active ? 600 : 400, fontSize: 14, cursor: "pointer",
                  marginBottom: -1, transition: "color 0.15s",
                }}
              >
                <Icon size={14} />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* ── Business Tab ────────────────────────────────────────────────── */}
        {tab === "business" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button className="btn-primary" onClick={saveBiz} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Save size={14} /> {bizSaved ? "Saved!" : "Save Changes"}
              </button>
            </div>

            <SectionCard title="Basic Info">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <FieldLabel>Business Name</FieldLabel>
                  <input placeholder="Leave blank until you have one" value={biz.name || ""} onChange={e => updateBiz("name", e.target.value)} />
                </div>
                <div>
                  <FieldLabel>Industry</FieldLabel>
                  <select value={biz.industry || ""} onChange={e => updateBiz("industry", e.target.value)}>
                    <option value="">Select…</option>
                    {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
                  </select>
                </div>
                <div>
                  <FieldLabel>Stage</FieldLabel>
                  <select value={biz.stage || ""} onChange={e => updateBiz("stage", e.target.value)}>
                    <option value="">Select…</option>
                    {STAGES.map(s => <option key={s} value={s} style={{ textTransform: "capitalize" }}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <FieldLabel>Entity Type</FieldLabel>
                  <select value={biz.entityType || ""} onChange={e => updateBiz("entityType", e.target.value)}>
                    <option value="">Select…</option>
                    {ENTITY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div style={{ gridColumn: "span 2" }}>
                  <FieldLabel>Description</FieldLabel>
                  <textarea rows={2} value={biz.description || ""} onChange={e => updateBiz("description", e.target.value)} />
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Legal & Tax">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <FieldLabel>EIN / Tax ID</FieldLabel>
                  <input placeholder="XX-XXXXXXX" value={biz.taxId || ""} onChange={e => updateBiz("taxId", e.target.value)} />
                </div>
                <div>
                  <FieldLabel>Founded Year</FieldLabel>
                  <input placeholder="2024" value={biz.founded || ""} onChange={e => updateBiz("founded", e.target.value)} />
                </div>
                <div>
                  <FieldLabel>Number of Employees</FieldLabel>
                  <input type="number" value={biz.headcount || ""} onChange={e => updateBiz("headcount", e.target.value)} />
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Contact & Location">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                <div>
                  <FieldLabel>Email</FieldLabel>
                  <input type="email" value={biz.email || ""} onChange={e => updateBiz("email", e.target.value)} />
                </div>
                <div>
                  <FieldLabel>Phone</FieldLabel>
                  <input value={biz.phone || ""} onChange={e => updateBiz("phone", e.target.value)} />
                </div>
                <div>
                  <FieldLabel>Website</FieldLabel>
                  <input placeholder="https://" value={biz.website || ""} onChange={e => updateBiz("website", e.target.value)} />
                </div>
                <div>
                  <FieldLabel>Address</FieldLabel>
                  <input value={biz.address || ""} onChange={e => updateBiz("address", e.target.value)} />
                </div>
                <div>
                  <FieldLabel>City</FieldLabel>
                  <input value={biz.city || ""} onChange={e => updateBiz("city", e.target.value)} />
                </div>
                <div>
                  <FieldLabel>State</FieldLabel>
                  <input placeholder="CA" value={biz.state || ""} onChange={e => updateBiz("state", e.target.value)} />
                </div>
                <div>
                  <FieldLabel>ZIP</FieldLabel>
                  <input value={biz.zip || ""} onChange={e => updateBiz("zip", e.target.value)} />
                </div>
                <div>
                  <FieldLabel>Country</FieldLabel>
                  <input value={biz.country || ""} onChange={e => updateBiz("country", e.target.value)} />
                </div>
              </div>
            </SectionCard>
          </div>
        )}

        {/* ── Providers Tab ───────────────────────────────────────────────── */}
        {tab === "providers" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button className="btn-primary" onClick={saveCfg} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Save size={14} /> {cfgSaved ? "Saved!" : "Save All"}
              </button>
            </div>

            {/* OpenRouter */}
            <SectionCard
              title="OpenRouter"
              subtitle="Cloud model access. Supports 200+ models including GPT-4o, Claude, Gemini, Llama, and more."
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

                {cfgMeta.envOverride && (
                  <div style={{ padding: "8px 12px", borderRadius: 6, background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)", fontSize: 12, color: "var(--muted)" }}>
                    OPENROUTER_API_KEY is set in <code>.env</code> — it overrides the value below.
                  </div>
                )}

                <div>
                  <FieldLabel>API Key</FieldLabel>
                  <div style={{ display: "flex", gap: 8 }}>
                    <div style={{ position: "relative", flex: 1 }}>
                      <input
                        type={showKey ? "text" : "password"}
                        value={cfg.openrouter.apiKey}
                        onChange={e => setCfg(c => ({ ...c, openrouter: { ...c.openrouter, apiKey: e.target.value } }))}
                        placeholder={cfgMeta.apiKeySet ? cfgMeta.apiKeyMasked : "sk-or-v1-…"}
                        style={{ width: "100%", paddingRight: 40 }}
                      />
                      <button
                        onClick={() => setShowKey(s => !s)}
                        style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--muted)" }}
                      >
                        {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                    <button
                      className="btn-ghost"
                      onClick={() => testProvider("openrouter")}
                      style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, flexShrink: 0 }}
                    >
                      <RefreshCw size={13} /> Test
                    </button>
                  </div>
                  <div style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 8 }}>
                    {cfgMeta.apiKeySet && !cfg.openrouter.apiKey && (
                      <span style={{ fontSize: 11, color: "var(--success)" }}>
                        <CheckCircle2 size={10} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />
                        Key saved
                      </span>
                    )}
                    <a
                      href="https://openrouter.ai/keys"
                      target="_blank" rel="noreferrer"
                      style={{ fontSize: 11, color: "var(--accent)", display: "inline-flex", alignItems: "center", gap: 4 }}
                    >
                      Get API key <ExternalLink size={10} />
                    </a>
                  </div>
                </div>

                <div>
                  <FieldLabel>Default Model (system calls)</FieldLabel>
                  <input
                    value={cfg.openrouter.defaultModel}
                    onChange={e => setCfg(c => ({ ...c, openrouter: { ...c.openrouter, defaultModel: e.target.value } }))}
                    placeholder="openai/gpt-4o-mini"
                  />
                  <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>
                    Used when no persona model is set. Full model list at openrouter.ai/models
                  </p>
                </div>

                <TestResultBadge result={orTest} />
              </div>
            </SectionCard>

            {/* Ollama */}
            <SectionCard
              title="Ollama"
              subtitle="Run models locally. No internet required. Models stay on your machine."
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div>
                  <FieldLabel>Ollama Base URL</FieldLabel>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      value={cfg.ollama.baseUrl}
                      onChange={e => setCfg(c => ({ ...c, ollama: { ...c.ollama, baseUrl: e.target.value } }))}
                      placeholder="http://localhost:11434"
                      style={{ flex: 1 }}
                    />
                    <button
                      className="btn-ghost"
                      onClick={() => testProvider("ollama")}
                      style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, flexShrink: 0 }}
                    >
                      <RefreshCw size={13} /> Check
                    </button>
                  </div>
                  <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>
                    Change if Ollama runs on a different host or port.
                  </p>
                </div>

                <div>
                  <FieldLabel>Default Model (system calls)</FieldLabel>
                  <input
                    value={cfg.ollama.defaultModel}
                    onChange={e => setCfg(c => ({ ...c, ollama: { ...c.ollama, defaultModel: e.target.value } }))}
                    placeholder="llama3"
                  />
                  <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>
                    Leave blank to auto-use the first installed model. Install models: <code style={{ fontSize: 10 }}>ollama pull llama3</code>
                  </p>
                </div>

                <TestResultBadge result={ollamaTest} />
              </div>
            </SectionCard>

            {/* Fallback Order */}
            <SectionCard
              title="Fallback Behavior"
              subtitle="When no persona model is selected, which provider does the AI use first?"
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {[
                  { value: "ollama-first",     label: "Ollama first",     desc: "Try local model first. Fall back to OpenRouter if unavailable." },
                  { value: "openrouter-first", label: "OpenRouter first", desc: "Try cloud first. Fall back to Ollama if API key missing or fails." },
                ].map(opt => (
                  <label
                    key={opt.value}
                    style={{
                      display: "flex", alignItems: "flex-start", gap: 12, padding: "12px 14px",
                      borderRadius: 8, cursor: "pointer",
                      background: cfg.system.fallbackOrder === opt.value ? "rgba(99,102,241,0.08)" : "rgba(255,255,255,0.02)",
                      border: `1px solid ${cfg.system.fallbackOrder === opt.value ? "rgba(99,102,241,0.3)" : "var(--card-border)"}`,
                    }}
                  >
                    <input
                      type="radio"
                      name="fallbackOrder"
                      value={opt.value}
                      checked={cfg.system.fallbackOrder === opt.value}
                      onChange={() => setCfg(c => ({ ...c, system: { fallbackOrder: opt.value } }))}
                      style={{ marginTop: 2 }}
                    />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{opt.label}</div>
                      <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 2 }}>{opt.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </SectionCard>
          </div>
        )}

        {/* ── System Tab ──────────────────────────────────────────────────── */}
        {tab === "system" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <SectionCard title="Storage Paths" subtitle="Where BizCore keeps its data. These are fixed and cannot be changed from the UI.">
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {[
                  { label: "Database",          value: "C:\\bizcore\\dev.db" },
                  { label: "Provider Config",   value: "C:\\bizcore\\config.json" },
                  { label: "Workflow Workspace", value: "C:\\bizcore\\workspace\\" },
                ].map(row => (
                  <div key={row.label} style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 14px", borderRadius: 8, background: "rgba(255,255,255,0.02)", border: "1px solid var(--card-border)" }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", minWidth: 140 }}>{row.label}</span>
                    <code style={{ fontSize: 12, color: "var(--foreground)", fontFamily: "monospace" }}>{row.value}</code>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="About" subtitle="BizCore local business management suite.">
              <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 13 }}>
                {[
                  ["Stack",    "Next.js 16 · TypeScript · Prisma 7 · SQLite"],
                  ["AI",       "OpenRouter (cloud) · Ollama (local) · provider-agnostic"],
                  ["Database", "SQLite via libsql adapter — fully local"],
                  ["Personas", "Custom AI identities with per-persona model routing"],
                  ["Workflows","DAG execution engine with human-in-the-loop approval"],
                ].map(([k, v]) => (
                  <div key={k} style={{ display: "flex", gap: 16 }}>
                    <span style={{ color: "var(--muted)", minWidth: 80, fontWeight: 600, fontSize: 12 }}>{k}</span>
                    <span style={{ color: "var(--foreground)" }}>{v}</span>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>
        )}
      </div>
    </AppShell>
  );
}
