// DAG workflow planner and executor.
// Persona = identity. Model = capability. Tools = execution. This file = orchestration.

import { prisma } from "./prisma";
import { buildPersonaPrompt, type PersonaData } from "./persona";
import { generateText, personaModelProfile, type ChatMessage } from "./model-engine";
import { runAiTool, runSearchTool, runFilesystemTool, runBrowserTool, type ToolName } from "./tools";

export type WorkflowNodeStatus = "pending" | "running" | "complete" | "failed" | "skipped";

export type WorkflowNode = {
  id: string;
  label: string;
  description: string;
  tool: ToolName;
  order: number;
  status: WorkflowNodeStatus;
  output?: string | null;
  error?: string | null;
};

export type WorkflowEdge = { from: string; to: string };

export type WorkflowTaskStatus =
  | "pending"
  | "planning"
  | "running"
  | "awaiting_approval"
  | "complete"
  | "failed"
  | "cancelled";

function parseNodes(raw: string | null): WorkflowNode[] {
  try { return JSON.parse(raw ?? "[]"); } catch { return []; }
}
function parseEdges(raw: string | null): WorkflowEdge[] {
  try { return JSON.parse(raw ?? "[]"); } catch { return []; }
}
function parseContext(raw: string | null): Record<string, string> {
  try { return JSON.parse(raw ?? "{}"); } catch { return {}; }
}

async function saveNodes(
  taskId: string,
  nodes: WorkflowNode[],
  context: Record<string, string>,
  status?: WorkflowTaskStatus,
  output?: string
) {
  await prisma.workflowTask.update({
    where: { id: taskId },
    data: {
      nodes: JSON.stringify(nodes),
      context: JSON.stringify(context),
      ...(status ? { status } : {}),
      ...(output !== undefined ? { output } : {}),
      updatedAt: new Date(),
    },
  });
}

function buildContextString(context: Record<string, string>, nodes: WorkflowNode[]): string {
  return nodes
    .filter(n => n.status === "complete" && context[n.id])
    .map(n => `## ${n.label}\n${context[n.id]}`)
    .join("\n\n---\n\n");
}

function compileOutput(nodes: WorkflowNode[], context: Record<string, string>): string {
  const sections = nodes
    .filter(n => n.status === "complete" && context[n.id] && n.tool !== "human_review")
    .map(n => `## ${n.label}\n${context[n.id]}`)
    .join("\n\n---\n\n");
  return sections || "No output produced.";
}

// ── Plan ─────────────────────────────────────────────────────────────────────

export async function planWorkflow(
  taskId: string,
  request: string,
  personaId: string | null,
  businessId: string
) {
  await prisma.workflowTask.update({
    where: { id: taskId },
    data: { status: "planning", description: request, updatedAt: new Date() },
  });

  let persona: PersonaData | null = null;
  if (personaId) {
    const found = await prisma.persona.findUnique({ where: { id: personaId } });
    if (found) persona = found as unknown as PersonaData;
  }

  const biz = await prisma.business.findUnique({
    where: { id: businessId },
    select: { name: true, industry: true, stage: true, state: true, entityType: true },
  });

  const planPrompt = `You are building an execution workflow for a business AI system.

Task request: "${request}"
${persona ? `Persona executing: ${persona.name} (${(persona as unknown as Record<string,unknown>).role || "General"})` : ""}
Business context: ${JSON.stringify(biz)}

Available tools:
- ai: Generate text, draft documents, analyze, synthesize
- search: Look up current information via web search
- filesystem: Save documents to local workspace
- browser: Navigate websites, extract page content, fetch URLs
- human_review: Present completed work to user (ALWAYS the final node)

Generate a workflow DAG as JSON with this exact structure:
{
  "title": "Short task title (max 60 chars)",
  "nodes": [
    {
      "id": "n1",
      "label": "Short step name (max 40 chars)",
      "description": "Specific instructions for this step — what to produce",
      "tool": "ai|search|filesystem|browser|human_review",
      "order": 0
    }
  ],
  "edges": [
    {"from": "n1", "to": "n2"}
  ]
}

Rules:
- ALWAYS end with exactly one human_review node (last step)
- Use search for finding current regulations, forms, requirements, pricing
- Use ai for drafting, filling out, analyzing, synthesizing
- Use filesystem to save finalized documents
- Use browser only if a specific URL must be visited
- Keep it linear unless branching is truly needed
- Max 8 nodes total
- human_review node: label="Present to User", description="Compile all outputs for review"

Return ONLY the JSON object. No markdown fences, no explanation.`;

  const messages: ChatMessage[] = [{ role: "user", content: planPrompt }];
  const modelProfile = persona ? personaModelProfile(persona as Parameters<typeof personaModelProfile>[0]) : null;
  const raw = await generateText(messages, modelProfile);

  let dag: { title: string; nodes: Omit<WorkflowNode, "status">[], edges: WorkflowEdge[] };
  try {
    const match = raw.match(/\{[\s\S]*\}/);
    dag = JSON.parse(match?.[0] ?? "{}") as typeof dag;
    if (!dag.nodes?.length) throw new Error("empty");
  } catch {
    // Minimal fallback plan
    dag = {
      title: request.slice(0, 60),
      nodes: [
        { id: "n1", label: "Research & Gather Info", description: `Research and gather information needed for: ${request}`, tool: "search", order: 0 },
        { id: "n2", label: "Draft Output", description: `Based on research, draft a complete response for: ${request}`, tool: "ai", order: 1 },
        { id: "n3", label: "Save Documents", description: "Save drafted output to workspace", tool: "filesystem", order: 2 },
        { id: "n4", label: "Present to User", description: "Compile all outputs for user review", tool: "human_review", order: 3 },
      ],
      edges: [
        { from: "n1", to: "n2" },
        { from: "n2", to: "n3" },
        { from: "n3", to: "n4" },
      ],
    };
  }

  // Ensure human_review is the final node
  const hasReview = dag.nodes.some(n => n.tool === "human_review");
  if (!hasReview) {
    const reviewId = `n${dag.nodes.length + 1}`;
    const lastId = dag.nodes[dag.nodes.length - 1]?.id;
    dag.nodes.push({ id: reviewId, label: "Present to User", description: "Compile all outputs for user review", tool: "human_review", order: dag.nodes.length });
    if (lastId) dag.edges.push({ from: lastId, to: reviewId });
  }

  const nodes: WorkflowNode[] = dag.nodes.map(n => ({ ...n, status: "pending", output: null, error: null }));

  await prisma.workflowTask.update({
    where: { id: taskId },
    data: {
      title: dag.title || request.slice(0, 60),
      nodes: JSON.stringify(nodes),
      edges: JSON.stringify(dag.edges),
      status: "running",
      updatedAt: new Date(),
    },
  });
}

// ── Execute ───────────────────────────────────────────────────────────────────

export async function executeWorkflow(taskId: string) {
  const task = await prisma.workflowTask.findUnique({ where: { id: taskId } });
  if (!task) throw new Error("Workflow not found");
  if (task.status === "awaiting_approval" || task.status === "complete" || task.status === "cancelled") return;

  let persona: PersonaData | null = null;
  if (task.personaId) {
    const found = await prisma.persona.findUnique({ where: { id: task.personaId } });
    if (found) persona = found as unknown as PersonaData;
  }

  const modelProfile = persona ? personaModelProfile(persona as Parameters<typeof personaModelProfile>[0]) : null;
  const personaSystemPrompt = persona ? buildPersonaPrompt(persona) : "";

  const nodes = parseNodes(task.nodes);
  const edges = parseEdges(task.edges);
  const context = parseContext(task.context);

  let progressed = true;
  while (progressed) {
    progressed = false;

    const pendingNodes = nodes
      .filter(n => n.status === "pending")
      .sort((a, b) => a.order - b.order);

    if (pendingNodes.length === 0) break;

    for (const node of pendingNodes) {
      // Check all dependencies are complete
      const deps = edges.filter(e => e.to === node.id).map(e => e.from);
      const allDepsComplete = deps.every(d => nodes.find(n => n.id === d)?.status === "complete");
      if (!allDepsComplete) continue;

      if (node.tool === "human_review") {
        node.status = "complete";
        context[node.id] = "Presented to user for review.";
        const finalOutput = compileOutput(nodes, context);
        await saveNodes(taskId, nodes, context, "awaiting_approval", finalOutput);
        return;
      }

      // Mark running
      node.status = "running";
      await saveNodes(taskId, nodes, context);

      const contextStr = buildContextString(context, nodes);

      try {
        const toolInput = {
          nodeId: node.id,
          label: node.label,
          description: node.description,
          tool: node.tool,
          context: contextStr,
          taskId,
          modelProfile,
          personaSystemPrompt,
        };

        let result: string;
        switch (node.tool) {
          case "ai":         result = await runAiTool(toolInput); break;
          case "search":     result = await runSearchTool(toolInput); break;
          case "filesystem": result = await runFilesystemTool(toolInput); break;
          case "browser":    result = await runBrowserTool(toolInput); break;
          default:           result = `Unknown tool: ${node.tool as string}`;
        }

        node.status = "complete";
        node.output = result;
        context[node.id] = result;
        progressed = true;
      } catch (err) {
        node.status = "failed";
        node.error = String(err);
        await saveNodes(taskId, nodes, context, "failed");
        await prisma.workflowTask.update({
          where: { id: taskId },
          data: { errorMsg: `Step "${node.label}" failed: ${String(err)}` },
        });
        return;
      }

      await saveNodes(taskId, nodes, context);
    }
  }

  // If we reach here with no human_review, set awaiting_approval anyway
  const anyPending = nodes.some(n => n.status === "pending");
  if (!anyPending) {
    const finalOutput = compileOutput(nodes, context);
    await saveNodes(taskId, nodes, context, "awaiting_approval", finalOutput);
  }
}
