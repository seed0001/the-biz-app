"use client";
import { useEffect, useRef, useState } from "react";
import AppShell from "@/components/AppShell";
import { Send, Sparkles, User, ChevronDown } from "lucide-react";
import { parseJsonField, type PersonaData } from "@/lib/persona";

type Message = { id: string; role: string; content: string; createdAt: string; personaId?: string };

type PersonaOption = PersonaData & { id: string; employeeId?: string };

export default function AIPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [personas, setPersonas] = useState<PersonaOption[]>([]);
  const [activePersonaId, setActivePersonaId] = useState<string>("");
  const [showPersonaPicker, setShowPersonaPicker] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function loadMessages() {
    const res = await fetch("/api/ai");
    setMessages(await res.json());
  }

  useEffect(() => {
    loadMessages();
    fetch("/api/personas")
      .then(r => r.json())
      .then((ps: PersonaOption[]) => setPersonas(ps.filter(p => p.isActive)));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    if (!input.trim() || loading) return;
    const msg = input.trim();
    setInput("");
    setLoading(true);
    setMessages(m => [...m, {
      id: Date.now().toString(), role: "user", content: msg,
      createdAt: new Date().toISOString(), personaId: activePersonaId || undefined,
    }]);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          personaId: activePersonaId || undefined,
        }),
      });
      const { reply } = await res.json();
      setMessages(m => [...m, {
        id: (Date.now() + 1).toString(), role: "assistant", content: reply,
        createdAt: new Date().toISOString(), personaId: activePersonaId || undefined,
      }]);
    } finally {
      setLoading(false);
    }
  }

  const activePersona = personas.find(p => p.id === activePersonaId) || null;

  const suggestions = [
    "What compliance items do I need to complete first?",
    "How do I set up payroll for my first employee?",
    "What business licenses do I need in my state?",
    "Give me a 90-day action plan for my business stage",
    "What's my biggest financial risk right now?",
  ];

  function getPersonaLabel(personaId?: string) {
    if (!personaId) return null;
    return personas.find(p => p.id === personaId)?.name || null;
  }

  return (
    <AppShell>
      <div style={{ maxWidth: 800, display: "flex", flexDirection: "column", height: "calc(100vh - 64px)" }}>
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <h1 style={{ fontSize: 24, fontWeight: 700 }}>AI Business Assistant</h1>
              <p style={{ color: "var(--muted)", marginTop: 4 }}>
                Ask anything — compliance, payroll, strategy, or what to do next.
              </p>
            </div>

            {/* Persona Selector */}
            <div style={{ position: "relative" }}>
              <button
                onClick={() => setShowPersonaPicker(p => !p)}
                style={{
                  display: "flex", alignItems: "center", gap: 8,
                  background: activePersona ? "rgba(99,102,241,0.12)" : "var(--card)",
                  border: `1px solid ${activePersona ? "rgba(99,102,241,0.4)" : "var(--card-border)"}`,
                  borderRadius: 8, padding: "8px 12px", cursor: "pointer",
                  color: activePersona ? "var(--accent)" : "var(--muted)", fontSize: 13,
                }}
              >
                <Sparkles size={13} />
                <span>{activePersona ? activePersona.name : "No persona"}</span>
                <ChevronDown size={12} />
              </button>

              {showPersonaPicker && (
                <div style={{
                  position: "absolute", right: 0, top: "calc(100% + 6px)", zIndex: 50,
                  background: "var(--card)", border: "1px solid var(--card-border)",
                  borderRadius: 10, padding: 8, minWidth: 220, boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
                }}>
                  <button
                    onClick={() => { setActivePersonaId(""); setShowPersonaPicker(false); }}
                    style={{
                      display: "block", width: "100%", textAlign: "left", padding: "8px 10px",
                      borderRadius: 6, background: !activePersonaId ? "rgba(99,102,241,0.1)" : "transparent",
                      color: !activePersonaId ? "var(--accent)" : "var(--muted)", border: "none",
                      cursor: "pointer", fontSize: 13,
                    }}
                  >
                    Default assistant
                  </button>
                  {personas.length > 0 && (
                    <div style={{ borderTop: "1px solid var(--card-border)", margin: "6px 0" }} />
                  )}
                  {personas.map(p => {
                    const traits = parseJsonField(p.personalityTraits).slice(0, 2);
                    return (
                      <button
                        key={p.id}
                        onClick={() => { setActivePersonaId(p.id); setShowPersonaPicker(false); }}
                        style={{
                          display: "block", width: "100%", textAlign: "left", padding: "8px 10px",
                          borderRadius: 6, background: activePersonaId === p.id ? "rgba(99,102,241,0.1)" : "transparent",
                          color: "var(--foreground)", border: "none", cursor: "pointer",
                        }}
                      >
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{p.name}</div>
                        <div style={{ color: "var(--muted)", fontSize: 11 }}>
                          {p.role}{traits.length ? ` · ${traits.join(", ")}` : ""}
                        </div>
                      </button>
                    );
                  })}
                  {personas.length === 0 && (
                    <p style={{ color: "var(--muted)", fontSize: 12, padding: "6px 10px" }}>
                      No active personas. <a href="/personas" style={{ color: "var(--accent)" }}>Create one</a>
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Active persona strip */}
          {activePersona && (
            <div style={{
              marginTop: 10, padding: "8px 12px", borderRadius: 8,
              background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)",
              display: "flex", gap: 16, fontSize: 12, color: "var(--muted)",
            }}>
              <span>Persona: <strong style={{ color: "var(--accent)" }}>{activePersona.name}</strong></span>
              {activePersona.tone && <span>Tone: <strong style={{ color: "var(--foreground)" }}>{activePersona.tone}</strong></span>}
              {activePersona.riskTolerance && <span>Risk: <strong style={{ color: "var(--foreground)" }}>{activePersona.riskTolerance}</strong></span>}
              {activePersona.communicationStyle && <span>Style: <strong style={{ color: "var(--foreground)" }}>{activePersona.communicationStyle}</strong></span>}
            </div>
          )}
        </div>

        {/* Messages */}
        <div style={{
          flex: 1, overflowY: "auto", display: "flex",
          flexDirection: "column", gap: 16, paddingBottom: 20,
        }}
          onClick={() => setShowPersonaPicker(false)}
        >
          {messages.length === 0 && (
            <div>
              <div style={{
                background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)",
                borderRadius: 12, padding: 24, marginBottom: 20, textAlign: "center",
              }}>
                <Sparkles size={28} color="var(--accent)" style={{ margin: "0 auto 10px" }} />
                <h3 style={{ fontWeight: 600, marginBottom: 6 }}>Your AI is ready</h3>
                <p style={{ color: "var(--muted)", fontSize: 13 }}>
                  I have full context of your business. Select a persona above to change how I respond.
                </p>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {suggestions.map(s => (
                  <button key={s} onClick={() => setInput(s)} style={{
                    background: "var(--card)", border: "1px solid var(--card-border)",
                    borderRadius: 8, padding: "10px 14px", textAlign: "left",
                    color: "var(--muted)", fontSize: 13, cursor: "pointer",
                  }}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map(msg => {
            const pLabel = msg.role === "assistant" ? getPersonaLabel(msg.personaId) : null;
            return (
              <div key={msg.id} style={{
                display: "flex", gap: 12,
                flexDirection: msg.role === "user" ? "row-reverse" : "row",
                alignItems: "flex-start",
              }}>
                <div style={{
                  width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
                  background: msg.role === "user" ? "var(--accent)" : "rgba(99,102,241,0.2)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  {msg.role === "user"
                    ? <User size={14} color="white" />
                    : <Sparkles size={14} color="var(--accent)" />}
                </div>
                <div>
                  {pLabel && msg.role === "assistant" && (
                    <div style={{ fontSize: 10, color: "var(--muted)", marginBottom: 3, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                      {pLabel}
                    </div>
                  )}
                  <div style={{
                    maxWidth: 560,
                    background: msg.role === "user" ? "var(--accent)" : "var(--card)",
                    border: msg.role === "user" ? "none" : "1px solid var(--card-border)",
                    borderRadius: 12, padding: "12px 16px",
                    color: msg.role === "user" ? "white" : "var(--foreground)",
                    fontSize: 14, lineHeight: 1.6, whiteSpace: "pre-wrap",
                  }}>
                    {msg.content}
                  </div>
                </div>
              </div>
            );
          })}

          {loading && (
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(99,102,241,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Sparkles size={14} color="var(--accent)" />
              </div>
              <div style={{ background: "var(--card)", border: "1px solid var(--card-border)", borderRadius: 12, padding: "12px 16px" }}>
                <div style={{ display: "flex", gap: 4 }}>
                  {[0, 1, 2].map(i => (
                    <div key={i} style={{
                      width: 6, height: 6, borderRadius: "50%", background: "var(--accent)",
                      animation: `pulse 1s ${i * 0.2}s infinite`,
                    }} />
                  ))}
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div style={{ paddingTop: 16, borderTop: "1px solid var(--card-border)" }}
          onClick={() => setShowPersonaPicker(false)}>
          <div style={{ display: "flex", gap: 10 }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
              placeholder={activePersona ? `Ask ${activePersona.name}…` : "Ask about your business…"}
              style={{ flex: 1 }}
            />
            <button className="btn-primary" onClick={send} disabled={!input.trim() || loading}
              style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0, opacity: (!input.trim() || loading) ? 0.5 : 1 }}>
              <Send size={14} /> Send
            </button>
          </div>
        </div>

        <style>{`
          @keyframes pulse { 0%,100% { opacity:0.3 } 50% { opacity:1 } }
        `}</style>
      </div>
    </AppShell>
  );
}
