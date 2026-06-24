"use client";
import { useEffect, useState, useCallback } from "react";
import AppShell from "@/components/AppShell";
import {
  Plus, Trash2, RefreshCw, Save, Sparkles, User, ChevronRight, Zap,
} from "lucide-react";
import {
  TONE_OPTIONS, TRAIT_OPTIONS, PRIORITY_OPTIONS,
  COMM_STYLE_OPTIONS, ROLE_OPTIONS, RISK_OPTIONS,
  parseJsonField, serializeJsonField,
  type PersonaData,
} from "@/lib/persona";

type Employee = { id: string; firstName: string; lastName: string; title?: string };

type AvailableModel = { id: string; name: string };

type Skill = {
  id: string;
  name: string;
  category: string;
  description?: string | null;
  executionMode: string;
  isActive: boolean;
};

type NewSkill = {
  name: string;
  category: string;
  executionMode: string;
  description: string;
};

const SKILL_CATEGORIES = ["finance","hr","marketing","ops","legal","research","admin","sales","tech"];
const EXEC_MODES = ["manual","semi-auto","auto"];

type FormState = {
  name: string;
  role: string;
  age: string;
  tone: string;
  personalityTraits: string[];
  communicationStyle: string;
  priorities: string[];
  riskTolerance: string;
  voiceStyle: string;
  backgroundNotes: string;
  customNotes: string;
  employeeId: string;
  isActive: boolean;
  modelProvider: string;
  modelId: string;
  modelCustom: string;
  modelTemp: string;
  modelMaxTokens: string;
};

const EMPTY_FORM: FormState = {
  name: "", role: "", age: "", tone: "", personalityTraits: [],
  communicationStyle: "", priorities: [], riskTolerance: "medium",
  voiceStyle: "", backgroundNotes: "", customNotes: "",
  employeeId: "", isActive: true,
  modelProvider: "", modelId: "", modelCustom: "", modelTemp: "", modelMaxTokens: "",
};

type FullPersona = PersonaData & {
  employeeId?: string;
  modelProvider?: string | null;
  modelId?: string | null;
  modelCustom?: string | null;
  modelTemp?: number | null;
  modelMaxTokens?: number | null;
};

function personaToForm(p: FullPersona): FormState {
  return {
    name: p.name,
    role: p.role || "",
    age: p.age != null ? String(p.age) : "",
    tone: p.tone || "",
    personalityTraits: parseJsonField(p.personalityTraits),
    communicationStyle: p.communicationStyle || "",
    priorities: parseJsonField(p.priorities),
    riskTolerance: p.riskTolerance || "medium",
    voiceStyle: p.voiceStyle || "",
    backgroundNotes: p.backgroundNotes || "",
    customNotes: p.customNotes || "",
    employeeId: p.employeeId || "",
    isActive: p.isActive,
    modelProvider: p.modelProvider || "",
    modelId: p.modelId || "",
    modelCustom: p.modelCustom || "",
    modelTemp: p.modelTemp != null ? String(p.modelTemp) : "",
    modelMaxTokens: p.modelMaxTokens != null ? String(p.modelMaxTokens) : "",
  };
}

function formToPayload(f: FormState) {
  return {
    name: f.name,
    role: f.role || null,
    age: f.age ? parseInt(f.age) : null,
    tone: f.tone || null,
    personalityTraits: f.personalityTraits.length ? serializeJsonField(f.personalityTraits) : null,
    communicationStyle: f.communicationStyle || null,
    priorities: f.priorities.length ? serializeJsonField(f.priorities) : null,
    riskTolerance: f.riskTolerance,
    voiceStyle: f.voiceStyle || null,
    backgroundNotes: f.backgroundNotes || null,
    customNotes: f.customNotes || null,
    employeeId: f.employeeId || null,
    isActive: f.isActive,
    modelProvider: f.modelProvider || null,
    modelId: f.modelId || null,
    modelIsLocal: f.modelProvider === "ollama",
    modelCustom: f.modelCustom || null,
    modelTemp: f.modelTemp ? parseFloat(f.modelTemp) : null,
    modelMaxTokens: f.modelMaxTokens ? parseInt(f.modelMaxTokens) : null,
  };
}

function ToggleChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: "4px 10px", borderRadius: 100, fontSize: 12, fontWeight: 500,
        border: `1px solid ${active ? "var(--accent)" : "var(--card-border)"}`,
        background: active ? "rgba(99,102,241,0.15)" : "transparent",
        color: active ? "var(--accent)" : "var(--muted)",
        cursor: "pointer", transition: "all 0.12s",
      }}
    >
      {label}
    </button>
  );
}

function RegenerateBtn({ onClick, loading, label }: { onClick: () => void; loading: boolean; label: string }) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      title={`Regenerate ${label}`}
      style={{
        background: "transparent", border: "none", cursor: loading ? "wait" : "pointer",
        color: "var(--muted)", padding: "2px 4px", display: "inline-flex", alignItems: "center",
      }}
    >
      <RefreshCw size={12} style={{ animation: loading ? "spin 1s linear infinite" : "none" }} />
    </button>
  );
}

export default function PersonasPage() {
  const [personas, setPersonas] = useState<FullPersona[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selected, setSelected] = useState<FullPersona | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [isNew, setIsNew] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [regenningField, setRegenningField] = useState<string | null>(null);
  const [availableModels, setAvailableModels] = useState<AvailableModel[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  // Skills
  const [skills, setSkills] = useState<Skill[]>([]);
  const [showAddSkill, setShowAddSkill] = useState(false);
  const [newSkill, setNewSkill] = useState<NewSkill>({ name: "", category: "ops", executionMode: "manual", description: "" });

  const load = useCallback(async () => {
    const [psRes, esRes] = await Promise.all([
      fetch("/api/personas"),
      fetch("/api/employees"),
    ]);
    const ps = psRes.ok ? await psRes.json() : [];
    const es = esRes.ok ? await esRes.json() : [];
    setPersonas(ps);
    setEmployees(es);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function loadSkills(personaId: string) {
    const res = await fetch(`/api/personas/${personaId}/skills`);
    setSkills(res.ok ? await res.json() as Skill[] : []);
  }

  async function addSkill() {
    if (!selected || !newSkill.name.trim()) return;
    await fetch(`/api/personas/${selected.id}/skills`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newSkill),
    });
    setNewSkill({ name: "", category: "ops", executionMode: "manual", description: "" });
    setShowAddSkill(false);
    await loadSkills(selected.id);
  }

  async function deleteSkill(skillId: string) {
    if (!selected) return;
    await fetch(`/api/personas/${selected.id}/skills/${skillId}`, { method: "DELETE" });
    await loadSkills(selected.id);
  }

  async function loadModels(provider: string) {
    if (!provider) { setAvailableModels([]); return; }
    setLoadingModels(true);
    try {
      const res = await fetch(`/api/models?provider=${provider}`);
      const list = await res.json() as AvailableModel[];
      setAvailableModels(list);
    } catch {
      setAvailableModels([]);
    } finally {
      setLoadingModels(false);
    }
  }

  function selectPersona(p: FullPersona) {
    setSelected(p);
    setForm(personaToForm(p));
    setIsNew(false);
    setShowAddSkill(false);
    if (p.modelProvider) loadModels(p.modelProvider);
    else setAvailableModels([]);
    loadSkills(p.id);
  }

  function startNew() {
    setSelected(null);
    setForm(EMPTY_FORM);
    setIsNew(true);
    setAvailableModels([]);
    setSkills([]);
    setShowAddSkill(false);
  }

  function updateForm(field: keyof FormState, value: FormState[keyof FormState]) {
    setForm(f => ({ ...f, [field]: value }));
  }

  function toggleTrait(trait: string) {
    setForm(f => ({
      ...f,
      personalityTraits: f.personalityTraits.includes(trait)
        ? f.personalityTraits.filter(t => t !== trait)
        : [...f.personalityTraits, trait],
    }));
  }

  function togglePriority(p: string) {
    setForm(f => ({
      ...f,
      priorities: f.priorities.includes(p)
        ? f.priorities.filter(x => x !== p)
        : [...f.priorities, p],
    }));
  }

  async function generateDraft() {
    if (!form.role) return;
    setGenerating(true);
    try {
      const emp = form.employeeId
        ? employees.find(e => e.id === form.employeeId)
        : undefined;
      const res = await fetch("/api/personas/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: form.role, employee: emp }),
      });
      const draft = await res.json();
      setForm(f => ({
        ...f,
        name: draft.name || f.name,
        tone: draft.tone || f.tone,
        personalityTraits: parseJsonField(draft.personalityTraits),
        communicationStyle: draft.communicationStyle || f.communicationStyle,
        priorities: parseJsonField(draft.priorities),
        riskTolerance: draft.riskTolerance || f.riskTolerance,
        backgroundNotes: draft.backgroundNotes || f.backgroundNotes,
      }));
    } finally {
      setGenerating(false);
    }
  }

  async function save() {
    if (!form.name) return;
    setSaving(true);
    try {
      const payload = formToPayload(form);
      if (isNew) {
        const res = await fetch("/api/personas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.error || `Save failed (${res.status})`); }
        const created = await res.json();
        setSelected(created);
        setIsNew(false);
      } else if (selected) {
        const res = await fetch(`/api/personas/${selected.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.error || `Save failed (${res.status})`); }
        const updated = await res.json();
        setSelected(updated);
      }
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function deletePersona(id: string) {
    await fetch(`/api/personas/${id}`, { method: "DELETE" });
    setSelected(null);
    setForm(EMPTY_FORM);
    setIsNew(false);
    await load();
  }

  async function regenerateField(field: string) {
    if (!selected) return;
    setRegenningField(field);
    try {
      const res = await fetch(`/api/personas/${selected.id}/regenerate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ field }),
      });
      const { value } = await res.json();
      if (field === "personalityTraits" || field === "priorities") {
        updateForm(field as keyof FormState, parseJsonField(String(value)));
      } else {
        updateForm(field as keyof FormState, String(value));
      }
    } finally {
      setRegenningField(null);
    }
  }

  const showEditor = isNew || selected !== null;
  const linkedEmployeeIds = personas
    .filter((p): p is FullPersona & { employeeId: string } => !!p.employeeId && (!selected || p.id !== selected.id))
    .map(p => p.employeeId);

  const fieldLabel = (label: string, field: string, canRegen = false) => (
    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
        {label}
      </label>
      {canRegen && !isNew && selected && (
        <RegenerateBtn
          label={label}
          loading={regenningField === field}
          onClick={() => regenerateField(field)}
        />
      )}
    </div>
  );

  return (
    <AppShell>
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      <div style={{ maxWidth: 1100, display: "flex", gap: 24, minHeight: "calc(100vh - 64px)" }}>

        {/* List Panel */}
        <div style={{ width: 260, flexShrink: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h1 style={{ fontSize: 18, fontWeight: 700 }}>Personas</h1>
            <button className="btn-primary" onClick={startNew}
              style={{ display: "flex", alignItems: "center", gap: 4, padding: "6px 12px", fontSize: 13 }}>
              <Plus size={13} /> New
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {personas.length === 0 && (
              <p style={{ color: "var(--muted)", fontSize: 13, padding: "12px 0" }}>
                No personas yet. Create one or generate from a role.
              </p>
            )}
            {personas.map(p => {
              const emp = p.employee as { firstName: string; lastName: string } | undefined | null;
              const isActive = selected?.id === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => selectPersona(p)}
                  style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    padding: "10px 12px", borderRadius: 8, textAlign: "left",
                    background: isActive ? "rgba(99,102,241,0.12)" : "var(--card)",
                    border: `1px solid ${isActive ? "var(--accent)" : "var(--card-border)"}`,
                    color: "var(--foreground)", cursor: "pointer", width: "100%",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{p.name}</div>
                    <div style={{ color: "var(--muted)", fontSize: 11, marginTop: 2 }}>
                      {p.role || "No role"}{emp ? ` · ${emp.firstName}` : ""}
                      {p.modelProvider ? ` · ${p.modelProvider === "ollama" ? "local" : "cloud"}` : ""}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    {!p.isActive && <span className="badge badge-gray" style={{ fontSize: 9 }}>off</span>}
                    <ChevronRight size={14} color="var(--muted)" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Editor Panel */}
        {showEditor ? (
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700 }}>
                  {isNew ? "New Persona" : form.name || "Edit Persona"}
                </h2>
                {!isNew && selected && (
                  <p style={{ color: "var(--muted)", fontSize: 12, marginTop: 2 }}>
                    ID: {selected.id.slice(0, 12)}…
                  </p>
                )}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {!isNew && selected && (
                  <button className="btn-ghost"
                    style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--danger)", borderColor: "rgba(239,68,68,0.3)" }}
                    onClick={() => deletePersona(selected.id)}>
                    <Trash2 size={13} /> Delete
                  </button>
                )}
                <button className="btn-primary" onClick={save} disabled={!form.name || saving}
                  style={{ display: "flex", alignItems: "center", gap: 6, opacity: (!form.name || saving) ? 0.5 : 1 }}>
                  <Save size={13} /> {saving ? "Saving…" : "Save"}
                </button>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>

              {/* Identity */}
              <div className="card" style={{ gridColumn: "span 2" }}>
                <h3 style={{ fontWeight: 600, marginBottom: 16, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--muted)" }}>Identity</h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 80px", gap: 14 }}>
                  <div>
                    {fieldLabel("Name", "name")}
                    <input value={form.name} onChange={e => updateForm("name", e.target.value)} placeholder="e.g. Alex Chen" />
                  </div>
                  <div>
                    {fieldLabel("Role", "role")}
                    <select value={form.role} onChange={e => updateForm("role", e.target.value)}>
                      <option value="">Select…</option>
                      {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                  <div>
                    {fieldLabel("Age", "age")}
                    <input type="number" min={18} max={80} value={form.age}
                      onChange={e => updateForm("age", e.target.value)} placeholder="—" />
                  </div>
                </div>
                <div style={{ marginTop: 14 }}>
                  {fieldLabel("Linked Employee", "employeeId")}
                  <select value={form.employeeId} onChange={e => updateForm("employeeId", e.target.value)}>
                    <option value="">None (standalone persona)</option>
                    {employees.map(e => {
                      const taken = linkedEmployeeIds.includes(e.id);
                      return (
                        <option key={e.id} value={e.id} disabled={taken}>
                          {e.firstName} {e.lastName}{e.title ? ` — ${e.title}` : ""}{taken ? " (assigned)" : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {form.role && (
                  <div style={{ marginTop: 14 }}>
                    <button
                      onClick={generateDraft}
                      disabled={generating}
                      style={{
                        display: "flex", alignItems: "center", gap: 6,
                        background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.3)",
                        color: "var(--accent)", borderRadius: 7, padding: "7px 14px",
                        fontSize: 13, fontWeight: 500, cursor: generating ? "wait" : "pointer",
                      }}
                    >
                      <Sparkles size={13} />
                      {generating ? "Generating draft…" : "Generate Draft from Role"}
                    </button>
                    <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 5 }}>
                      Fills tone, traits, priorities and style. All fields remain editable.
                    </p>
                  </div>
                )}
              </div>

              {/* Voice & Style */}
              <div className="card">
                <h3 style={{ fontWeight: 600, marginBottom: 16, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--muted)" }}>Voice & Style</h3>

                <div style={{ marginBottom: 16 }}>
                  {fieldLabel("Tone", "tone", true)}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {TONE_OPTIONS.map(t => (
                      <ToggleChip key={t} label={t} active={form.tone === t}
                        onClick={() => updateForm("tone", form.tone === t ? "" : t)} />
                    ))}
                  </div>
                </div>

                <div style={{ marginBottom: 16 }}>
                  {fieldLabel("Communication Style", "communicationStyle", true)}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {COMM_STYLE_OPTIONS.map(c => (
                      <ToggleChip key={c} label={c} active={form.communicationStyle === c}
                        onClick={() => updateForm("communicationStyle", form.communicationStyle === c ? "" : c)} />
                    ))}
                  </div>
                </div>

                <div>
                  {fieldLabel("Voice Style", "voiceStyle")}
                  <input value={form.voiceStyle} onChange={e => updateForm("voiceStyle", e.target.value)}
                    placeholder="Reserved for TTS mapping (e.g. deep-male, soft-female)" />
                  <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>Future use — not active yet.</p>
                </div>
              </div>

              {/* Behavior */}
              <div className="card">
                <h3 style={{ fontWeight: 600, marginBottom: 16, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--muted)" }}>Behavior</h3>

                <div style={{ marginBottom: 16 }}>
                  {fieldLabel("Risk Tolerance", "riskTolerance", true)}
                  <div style={{ display: "flex", gap: 6 }}>
                    {RISK_OPTIONS.map(r => (
                      <ToggleChip key={r} label={r} active={form.riskTolerance === r}
                        onClick={() => updateForm("riskTolerance", r)} />
                    ))}
                  </div>
                </div>

                <div>
                  {fieldLabel("Personality Traits", "personalityTraits", true)}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {TRAIT_OPTIONS.map(t => (
                      <ToggleChip key={t} label={t} active={form.personalityTraits.includes(t)}
                        onClick={() => toggleTrait(t)} />
                    ))}
                  </div>
                  {form.personalityTraits.length > 0 && (
                    <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 6 }}>
                      {form.personalityTraits.length} selected
                    </p>
                  )}
                </div>
              </div>

              {/* Priorities */}
              <div className="card">
                <h3 style={{ fontWeight: 600, marginBottom: 16, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--muted)" }}>Priorities</h3>
                {fieldLabel("Business Priorities", "priorities", true)}
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {PRIORITY_OPTIONS.map(p => (
                    <ToggleChip key={p} label={p} active={form.priorities.includes(p)}
                      onClick={() => togglePriority(p)} />
                  ))}
                </div>
                {form.priorities.length > 0 && (
                  <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 6 }}>
                    {form.priorities.join(" · ")}
                  </p>
                )}
              </div>

              {/* Notes */}
              <div className="card">
                <h3 style={{ fontWeight: 600, marginBottom: 16, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--muted)" }}>Notes</h3>
                <div style={{ marginBottom: 14 }}>
                  {fieldLabel("Background", "backgroundNotes", true)}
                  <textarea rows={2} value={form.backgroundNotes}
                    onChange={e => updateForm("backgroundNotes", e.target.value)}
                    placeholder="One sentence of factual role context. Not a biography." />
                </div>
                <div>
                  {fieldLabel("Custom Notes", "customNotes")}
                  <textarea rows={3} value={form.customNotes}
                    onChange={e => updateForm("customNotes", e.target.value)}
                    placeholder="Anything extra — quirks, overrides, edge cases." />
                </div>
              </div>

              {/* Skills */}
              {!isNew && selected && (
                <div className="card" style={{ gridColumn: "span 2" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Zap size={13} color="var(--muted)" />
                      <h3 style={{ fontWeight: 600, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--muted)" }}>Skills</h3>
                    </div>
                    <button
                      onClick={() => setShowAddSkill(s => !s)}
                      style={{ display: "flex", alignItems: "center", gap: 5, background: "transparent", border: "1px solid var(--card-border)", borderRadius: 6, padding: "4px 10px", fontSize: 12, color: "var(--muted)", cursor: "pointer" }}>
                      <Plus size={11} /> Add Skill
                    </button>
                  </div>

                  {skills.length === 0 && !showAddSkill && (
                    <p style={{ color: "var(--muted)", fontSize: 12 }}>No skills yet. Skills let this persona execute structured workflows.</p>
                  )}

                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {skills.map(s => (
                      <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 6, background: "rgba(255,255,255,0.03)", border: "1px solid var(--card-border)" }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{s.name}</div>
                          <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
                            {s.category} · {s.executionMode}
                            {s.description ? ` · ${s.description.slice(0, 50)}` : ""}
                          </div>
                        </div>
                        <span className="badge badge-gray" style={{ fontSize: 10, textTransform: "capitalize" }}>{s.executionMode}</span>
                        <button onClick={() => deleteSkill(s.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)", padding: 2, opacity: 0.6 }}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>

                  {showAddSkill && (
                    <div style={{ marginTop: 12, padding: "14px", borderRadius: 8, background: "rgba(99,102,241,0.05)", border: "1px solid rgba(99,102,241,0.2)" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 120px 120px", gap: 10, marginBottom: 10 }}>
                        <div>
                          <label style={{ fontSize: 11, color: "var(--muted)", fontWeight: 600, display: "block", marginBottom: 4 }}>SKILL NAME</label>
                          <input value={newSkill.name} onChange={e => setNewSkill(s => ({ ...s, name: e.target.value }))} placeholder="e.g. File Quarterly Taxes" />
                        </div>
                        <div>
                          <label style={{ fontSize: 11, color: "var(--muted)", fontWeight: 600, display: "block", marginBottom: 4 }}>CATEGORY</label>
                          <select value={newSkill.category} onChange={e => setNewSkill(s => ({ ...s, category: e.target.value }))}>
                            {SKILL_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                          </select>
                        </div>
                        <div>
                          <label style={{ fontSize: 11, color: "var(--muted)", fontWeight: 600, display: "block", marginBottom: 4 }}>MODE</label>
                          <select value={newSkill.executionMode} onChange={e => setNewSkill(s => ({ ...s, executionMode: e.target.value }))}>
                            {EXEC_MODES.map(m => <option key={m} value={m}>{m}</option>)}
                          </select>
                        </div>
                      </div>
                      <div style={{ marginBottom: 10 }}>
                        <label style={{ fontSize: 11, color: "var(--muted)", fontWeight: 600, display: "block", marginBottom: 4 }}>DESCRIPTION (optional)</label>
                        <input value={newSkill.description} onChange={e => setNewSkill(s => ({ ...s, description: e.target.value }))} placeholder="What this skill does" />
                      </div>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button className="btn-primary" onClick={addSkill} disabled={!newSkill.name.trim()}
                          style={{ fontSize: 12, padding: "6px 14px", opacity: !newSkill.name.trim() ? 0.5 : 1 }}>
                          Add
                        </button>
                        <button className="btn-ghost" onClick={() => setShowAddSkill(false)} style={{ fontSize: 12, padding: "6px 14px" }}>Cancel</button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Model */}
              <div className="card" style={{ gridColumn: "span 2" }}>
                <h3 style={{ fontWeight: 600, marginBottom: 4, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--muted)" }}>Model</h3>
                <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 16 }}>
                  Which AI model runs when this persona generates output. Persona controls identity. Model controls capability.
                </p>

                <div style={{ display: "grid", gridTemplateColumns: "160px 1fr", gap: 14, marginBottom: 14 }}>
                  <div>
                    {fieldLabel("Provider", "modelProvider")}
                    <select
                      value={form.modelProvider}
                      onChange={e => {
                        updateForm("modelProvider", e.target.value);
                        updateForm("modelId", "");
                        setAvailableModels([]);
                        if (e.target.value) loadModels(e.target.value);
                      }}
                    >
                      <option value="">None</option>
                      <option value="ollama">Ollama (local)</option>
                      <option value="openrouter">OpenRouter (cloud)</option>
                    </select>
                  </div>

                  {form.modelProvider && (
                    <div>
                      {fieldLabel("Model", "modelId")}
                      {loadingModels ? (
                        <div style={{ padding: "8px 0", color: "var(--muted)", fontSize: 13 }}>Loading models…</div>
                      ) : availableModels.length > 0 ? (
                        <select value={form.modelId} onChange={e => updateForm("modelId", e.target.value)}>
                          <option value="">Select a model…</option>
                          {availableModels.map(m => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                          ))}
                        </select>
                      ) : (
                        <div style={{ padding: "6px 0", color: "var(--muted)", fontSize: 12 }}>
                          {form.modelProvider === "ollama"
                            ? "Ollama not running or no models installed. Start Ollama and run: ollama pull llama3"
                            : "No models found. Check OPENROUTER_API_KEY in .env"}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {form.modelProvider && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 120px 120px", gap: 14 }}>
                    <div>
                      {fieldLabel("Override Model ID", "modelCustom")}
                      <input
                        value={form.modelCustom}
                        onChange={e => updateForm("modelCustom", e.target.value)}
                        placeholder={form.modelProvider === "ollama" ? "e.g. mistral:latest" : "e.g. anthropic/claude-3-haiku"}
                      />
                      <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>If set, overrides the selector above.</p>
                    </div>
                    <div>
                      {fieldLabel("Temperature", "modelTemp")}
                      <input
                        type="number" min={0} max={2} step={0.05}
                        value={form.modelTemp}
                        onChange={e => updateForm("modelTemp", e.target.value)}
                        placeholder="0.7"
                      />
                    </div>
                    <div>
                      {fieldLabel("Max Tokens", "modelMaxTokens")}
                      <input
                        type="number" min={64} max={8192} step={64}
                        value={form.modelMaxTokens}
                        onChange={e => updateForm("modelMaxTokens", e.target.value)}
                        placeholder="1024"
                      />
                    </div>
                  </div>
                )}

                {form.modelProvider && form.modelId && (
                  <div style={{ marginTop: 12, padding: "8px 12px", borderRadius: 6, background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.15)", fontSize: 12, color: "var(--muted)" }}>
                    Active: <strong style={{ color: "var(--foreground)" }}>{form.modelCustom || form.modelId}</strong>
                    {" "}via <strong style={{ color: form.modelProvider === "ollama" ? "var(--success)" : "var(--accent)" }}>
                      {form.modelProvider === "ollama" ? "Ollama (local)" : "OpenRouter (cloud)"}
                    </strong>
                  </div>
                )}
              </div>

              {/* Status */}
              <div className="card" style={{ gridColumn: "span 2", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontWeight: 600, marginBottom: 2 }}>Active</div>
                  <div style={{ color: "var(--muted)", fontSize: 12 }}>
                    Inactive personas are excluded from the AI assistant selector.
                  </div>
                </div>
                <button
                  onClick={() => updateForm("isActive", !form.isActive)}
                  style={{
                    width: 44, height: 24, borderRadius: 12, border: "none",
                    background: form.isActive ? "var(--accent)" : "var(--card-border)",
                    position: "relative", cursor: "pointer", transition: "background 0.2s", flexShrink: 0,
                  }}
                >
                  <div style={{
                    width: 18, height: 18, borderRadius: "50%", background: "white",
                    position: "absolute", top: 3,
                    left: form.isActive ? 23 : 3,
                    transition: "left 0.2s",
                  }} />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ textAlign: "center", color: "var(--muted)" }}>
              <User size={40} style={{ margin: "0 auto 12px", opacity: 0.3 }} />
              <p style={{ marginBottom: 16 }}>Select a persona to edit, or create a new one.</p>
              <button className="btn-primary" onClick={startNew}
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Plus size={14} /> New Persona
              </button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
