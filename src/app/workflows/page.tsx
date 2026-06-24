"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import AppShell from "@/components/AppShell";
import {
  Plus, GitBranch, Search, Globe, FolderOpen, Eye, Brain,
  CheckCircle2, XCircle, Clock, Loader2, AlertCircle, Trash2,
  ChevronDown, ChevronRight, RefreshCw, Check, X,
} from "lucide-react";

type WorkflowNode = {
  id: string;
  label: string;
  description: string;
  tool: "ai" | "search" | "filesystem" | "browser" | "human_review";
  order: number;
  status: "pending" | "running" | "complete" | "failed" | "skipped";
  output?: string | null;
  error?: string | null;
};

type WorkflowTask = {
  id: string;
  title: string;
  description?: string | null;
  status: string;
  nodes?: string | null;
  output?: string | null;
  errorMsg?: string | null;
  personaId?: string | null;
  createdAt: string;
  updatedAt: string;
};

type Persona = { id: string; name: string; role?: string | null };

const TOOL_META: Record<string, { icon: React.ElementType; color: string; label: string }> = {
  ai:           { icon: Brain,       color: "var(--accent)",  label: "AI" },
  search:       { icon: Search,      color: "#0ea5e9",        label: "Search" },
  filesystem:   { icon: FolderOpen,  color: "var(--warning)", label: "File" },
  browser:      { icon: Globe,       color: "#10b981",        label: "Browser" },
  human_review: { icon: Eye,         color: "#a855f7",        label: "Review" },
};

const STATUS_META: Record<string, { color: string; icon: React.ElementType; pulse?: boolean }> = {
  pending:            { color: "var(--muted)",    icon: Clock },
  planning:           { color: "var(--accent)",   icon: Loader2, pulse: true },
  running:            { color: "var(--accent)",   icon: Loader2, pulse: true },
  awaiting_approval:  { color: "var(--warning)",  icon: Eye },
  complete:           { color: "var(--success)",  icon: CheckCircle2 },
  failed:             { color: "var(--danger)",   icon: XCircle },
  cancelled:          { color: "var(--muted)",    icon: X },
};

const NODE_STATUS_META: Record<string, { color: string; pulse?: boolean }> = {
  pending:  { color: "var(--muted)" },
  running:  { color: "var(--accent)", pulse: true },
  complete: { color: "var(--success)" },
  failed:   { color: "var(--danger)" },
  skipped:  { color: "var(--muted)" },
};

function StatusDot({ status, size = 8 }: { status: string; size?: number }) {
  const meta = NODE_STATUS_META[status] ?? NODE_STATUS_META.pending;
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: meta.color, flexShrink: 0,
      animation: meta.pulse ? "pulse-glow 1.2s ease-in-out infinite" : "none",
    }} />
  );
}

export default function WorkflowsPage() {
  const [tasks, setTasks] = useState<WorkflowTask[]>([]);
  const [selected, setSelected] = useState<WorkflowTask | null>(null);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [newRequest, setNewRequest] = useState("");
  const [newPersonaId, setNewPersonaId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadTasks = useCallback(async () => {
    const res = await fetch("/api/workflows");
    const list = await res.json() as WorkflowTask[];
    setTasks(list);
    if (selected) {
      const updated = list.find(t => t.id === selected.id);
      if (updated) setSelected(updated);
    }
  }, [selected]);

  useEffect(() => {
    loadTasks();
    fetch("/api/personas").then(r => r.json()).then((ps: Persona[]) => setPersonas(ps.filter(p => (p as unknown as {isActive: boolean}).isActive)));
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  // Poll while any task is active
  useEffect(() => {
    const active = tasks.some(t => ["pending","planning","running"].includes(t.status));
    if (active && !pollRef.current) {
      pollRef.current = setInterval(loadTasks, 2500);
    } else if (!active && pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [tasks, loadTasks]);

  async function submitTask() {
    if (!newRequest.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request: newRequest.trim(), personaId: newPersonaId || undefined }),
      });
      const task = await res.json() as WorkflowTask;
      setNewRequest("");
      setNewPersonaId("");
      setShowNew(false);
      await loadTasks();
      setSelected(task);
    } finally {
      setSubmitting(false);
    }
  }

  async function approve() {
    if (!selected) return;
    await fetch(`/api/workflows/${selected.id}/approve`, { method: "POST" });
    await loadTasks();
  }

  async function cancel() {
    if (!selected) return;
    await fetch(`/api/workflows/${selected.id}/cancel`, { method: "POST" });
    await loadTasks();
  }

  async function deleteTask(id: string) {
    await fetch(`/api/workflows/${id}`, { method: "DELETE" });
    if (selected?.id === id) setSelected(null);
    await loadTasks();
  }

  function toggleNode(nodeId: string) {
    setExpandedNodes(s => {
      const next = new Set(s);
      next.has(nodeId) ? next.delete(nodeId) : next.add(nodeId);
      return next;
    });
  }

  const nodes: WorkflowNode[] = selected?.nodes ? (() => {
    try { return JSON.parse(selected.nodes); } catch { return []; }
  })() : [];

  const sortedNodes = [...nodes].sort((a, b) => a.order - b.order);

  const taskStatusMeta = selected ? (STATUS_META[selected.status] ?? STATUS_META.pending) : null;

  return (
    <AppShell>
      <style>{`
        @keyframes pulse-glow { 0%,100%{opacity:.5} 50%{opacity:1} }
        @keyframes spin { to{transform:rotate(360deg)} }
        .node-card:hover { background: rgba(255,255,255,0.03) !important; }
      `}</style>

      <div style={{ maxWidth: 1100, display: "flex", gap: 24, minHeight: "calc(100vh - 64px)" }}>

        {/* Task List */}
        <div style={{ width: 260, flexShrink: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h1 style={{ fontSize: 18, fontWeight: 700 }}>Workflows</h1>
            <button className="btn-primary" onClick={() => setShowNew(true)}
              style={{ display: "flex", alignItems: "center", gap: 4, padding: "6px 12px", fontSize: 13 }}>
              <Plus size={13} /> New
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {tasks.length === 0 && (
              <p style={{ color: "var(--muted)", fontSize: 13, padding: "12px 0" }}>
                No workflows yet. Create one to execute a task.
              </p>
            )}
            {tasks.map(t => {
              const meta = STATUS_META[t.status] ?? STATUS_META.pending;
              const StatusIcon = meta.icon;
              const active = selected?.id === t.id;
              return (
                <div
                  key={t.id}
                  onClick={() => setSelected(t)}
                  style={{
                    display: "flex", alignItems: "center", gap: 10, padding: "10px 12px",
                    borderRadius: 8, cursor: "pointer",
                    background: active ? "rgba(99,102,241,0.12)" : "var(--card)",
                    border: `1px solid ${active ? "var(--accent)" : "var(--card-border)"}`,
                    position: "relative",
                  }}
                >
                  <StatusIcon
                    size={14} color={meta.color}
                    style={{ flexShrink: 0, animation: meta.pulse ? "spin 1s linear infinite" : "none" }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {t.title}
                    </div>
                    <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 2, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      {t.status.replace("_", " ")}
                    </div>
                  </div>
                  <button
                    onClick={e => { e.stopPropagation(); deleteTask(t.id); }}
                    style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)", padding: 2, opacity: 0.5, flexShrink: 0 }}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Detail Panel */}
        {selected ? (
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                  {taskStatusMeta && (
                    <taskStatusMeta.icon
                      size={16} color={taskStatusMeta.color}
                      style={{ animation: taskStatusMeta.pulse ? "spin 1s linear infinite" : "none" }}
                    />
                  )}
                  <h2 style={{ fontSize: 18, fontWeight: 700 }}>{selected.title}</h2>
                </div>
                <div style={{ display: "flex", gap: 12, fontSize: 12, color: "var(--muted)" }}>
                  <span style={{ textTransform: "uppercase", letterSpacing: "0.06em", color: taskStatusMeta?.color }}>
                    {selected.status.replace("_", " ")}
                  </span>
                  <span>{new Date(selected.createdAt).toLocaleString()}</span>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {["pending","planning","running"].includes(selected.status) && (
                  <button className="btn-ghost" onClick={loadTasks}
                    style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                    <RefreshCw size={12} /> Refresh
                  </button>
                )}
                {selected.status === "awaiting_approval" && (
                  <>
                    <button className="btn-ghost"
                      style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--danger)", borderColor: "rgba(239,68,68,0.3)", fontSize: 13 }}
                      onClick={cancel}>
                      <X size={13} /> Cancel
                    </button>
                    <button className="btn-primary"
                      style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, background: "var(--success)", borderColor: "var(--success)" }}
                      onClick={approve}>
                      <Check size={13} /> Approve &amp; Complete
                    </button>
                  </>
                )}
                {["running","failed"].includes(selected.status) && (
                  <button className="btn-ghost"
                    style={{ display: "flex", alignItems: "center", gap: 6, color: "var(--danger)", borderColor: "rgba(239,68,68,0.3)", fontSize: 13 }}
                    onClick={cancel}>
                    <X size={13} /> Cancel
                  </button>
                )}
              </div>
            </div>

            {/* Awaiting approval banner */}
            {selected.status === "awaiting_approval" && (
              <div style={{
                padding: "12px 16px", borderRadius: 8, marginBottom: 20,
                background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.3)",
                display: "flex", alignItems: "center", gap: 10, fontSize: 13,
              }}>
                <Eye size={16} color="var(--warning)" />
                <span><strong style={{ color: "var(--warning)" }}>Ready for review.</strong> All steps complete. Verify the output below and approve or cancel.</span>
              </div>
            )}

            {selected.errorMsg && (
              <div style={{
                padding: "10px 14px", borderRadius: 8, marginBottom: 20,
                background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)",
                display: "flex", gap: 10, fontSize: 13,
              }}>
                <AlertCircle size={15} color="var(--danger)" style={{ flexShrink: 0, marginTop: 1 }} />
                <span style={{ color: "var(--danger)" }}>{selected.errorMsg}</span>
              </div>
            )}

            {/* Steps */}
            {sortedNodes.length > 0 && (
              <div className="card" style={{ marginBottom: 20 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                  <GitBranch size={14} color="var(--muted)" />
                  <span style={{ fontWeight: 600, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--muted)" }}>
                    Execution Steps
                  </span>
                  <span style={{ fontSize: 12, color: "var(--muted)" }}>
                    {sortedNodes.filter(n => n.status === "complete").length}/{sortedNodes.length}
                  </span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  {sortedNodes.map((node, i) => {
                    const toolMeta = TOOL_META[node.tool] ?? TOOL_META.ai;
                    const ToolIcon = toolMeta.icon;
                    const expanded = expandedNodes.has(node.id);
                    const hasOutput = !!(node.output || node.error);

                    return (
                      <div
                        key={node.id}
                        className="node-card"
                        style={{
                          borderRadius: 7, padding: "10px 12px",
                          background: "transparent", transition: "background 0.1s",
                        }}
                      >
                        <div
                          style={{ display: "flex", alignItems: "center", gap: 10, cursor: hasOutput ? "pointer" : "default" }}
                          onClick={() => hasOutput && toggleNode(node.id)}
                        >
                          {/* Step number */}
                          <div style={{
                            width: 22, height: 22, borderRadius: "50%", flexShrink: 0,
                            background: node.status === "complete" ? "rgba(16,185,129,0.15)"
                              : node.status === "failed" ? "rgba(239,68,68,0.15)"
                              : node.status === "running" ? "rgba(99,102,241,0.15)"
                              : "rgba(107,114,128,0.1)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            fontSize: 11, fontWeight: 700,
                            color: node.status === "complete" ? "var(--success)"
                              : node.status === "failed" ? "var(--danger)"
                              : node.status === "running" ? "var(--accent)"
                              : "var(--muted)",
                          }}>
                            {node.status === "complete" ? <CheckCircle2 size={12} />
                              : node.status === "failed" ? <XCircle size={12} />
                              : node.status === "running" ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} />
                              : i + 1}
                          </div>

                          {/* Tool icon */}
                          <div style={{
                            width: 28, height: 28, borderRadius: 6, flexShrink: 0,
                            background: `${toolMeta.color}15`,
                            display: "flex", alignItems: "center", justifyContent: "center",
                          }}>
                            <ToolIcon size={14} color={toolMeta.color} />
                          </div>

                          {/* Label + tool */}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 500, fontSize: 13 }}>{node.label}</div>
                            <div style={{ fontSize: 11, color: "var(--muted)", marginTop: 2 }}>
                              {toolMeta.label}{node.status === "running" ? " · running…" : ""}
                            </div>
                          </div>

                          {/* Status dot + expand */}
                          <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                            <StatusDot status={node.status} />
                            {hasOutput && (
                              expanded ? <ChevronDown size={13} color="var(--muted)" /> : <ChevronRight size={13} color="var(--muted)" />
                            )}
                          </div>
                        </div>

                        {/* Output expand */}
                        {expanded && hasOutput && (
                          <div style={{
                            marginTop: 10, marginLeft: 60, padding: "10px 12px", borderRadius: 6,
                            background: node.status === "failed" ? "rgba(239,68,68,0.05)" : "rgba(255,255,255,0.03)",
                            border: `1px solid ${node.status === "failed" ? "rgba(239,68,68,0.2)" : "var(--card-border)"}`,
                            fontSize: 12, color: node.status === "failed" ? "var(--danger)" : "var(--foreground)",
                            whiteSpace: "pre-wrap", lineHeight: 1.6, maxHeight: 300, overflowY: "auto",
                          }}>
                            {node.error || node.output}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Final Output */}
            {selected.output && (
              <div className="card">
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                  <Eye size={14} color="var(--warning)" />
                  <span style={{ fontWeight: 600, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--muted)" }}>
                    Compiled Output
                  </span>
                  {selected.status === "awaiting_approval" && (
                    <span className="badge badge-yellow" style={{ fontSize: 10 }}>Awaiting Approval</span>
                  )}
                </div>
                <div style={{
                  whiteSpace: "pre-wrap", fontSize: 13, lineHeight: 1.7,
                  color: "var(--foreground)", maxHeight: 480, overflowY: "auto",
                }}>
                  {selected.output}
                </div>
              </div>
            )}

            {/* Empty state while planning */}
            {["pending","planning"].includes(selected.status) && sortedNodes.length === 0 && (
              <div style={{ textAlign: "center", padding: 60, color: "var(--muted)" }}>
                <Loader2 size={28} style={{ margin: "0 auto 12px", animation: "spin 1s linear infinite" }} />
                <p>Planning workflow…</p>
              </div>
            )}
          </div>
        ) : (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ textAlign: "center", color: "var(--muted)" }}>
              <GitBranch size={40} style={{ margin: "0 auto 12px", opacity: 0.3 }} />
              <p style={{ marginBottom: 16 }}>Select a workflow or create a new one.</p>
              <button className="btn-primary" onClick={() => setShowNew(true)}
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Plus size={14} /> New Workflow
              </button>
            </div>
          </div>
        )}
      </div>

      {/* New Task Modal */}
      {showNew && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 100,
          background: "rgba(0,0,0,0.6)", display: "flex",
          alignItems: "center", justifyContent: "center",
        }} onClick={e => e.target === e.currentTarget && setShowNew(false)}>
          <div style={{
            background: "var(--card)", border: "1px solid var(--card-border)",
            borderRadius: 12, padding: 28, width: 520, maxWidth: "90vw",
          }}>
            <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>New Workflow Task</h3>
            <p style={{ color: "var(--muted)", fontSize: 13, marginBottom: 20 }}>
              Describe what needs to get done. The AI will plan the steps and execute them.
            </p>

            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 6 }}>
                Task Request
              </label>
              <textarea
                rows={4}
                value={newRequest}
                onChange={e => setNewRequest(e.target.value)}
                placeholder="e.g. Research and draft the forms needed to register a business license in Texas for a sole proprietorship retail shop"
                style={{ width: "100%", resize: "vertical" }}
                autoFocus
              />
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 6 }}>
                Executing Persona (optional)
              </label>
              <select value={newPersonaId} onChange={e => setNewPersonaId(e.target.value)}>
                <option value="">Default assistant</option>
                {personas.map(p => (
                  <option key={p.id} value={p.id}>{p.name}{p.role ? ` — ${p.role}` : ""}</option>
                ))}
              </select>
            </div>

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button className="btn-ghost" onClick={() => setShowNew(false)}>Cancel</button>
              <button
                className="btn-primary"
                onClick={submitTask}
                disabled={!newRequest.trim() || submitting}
                style={{ display: "flex", alignItems: "center", gap: 6, opacity: (!newRequest.trim() || submitting) ? 0.5 : 1 }}
              >
                {submitting ? <><Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> Planning…</> : <><GitBranch size={13} /> Plan &amp; Execute</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
