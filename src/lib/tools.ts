// Tool execution layer — each function does one real-world action.
// No persona logic here. Routing lives in workflow-engine.ts.

import fs from "fs";
import path from "path";
import { generateText, type ChatMessage, type ModelProfile } from "./model-engine";

export type ToolName = "ai" | "search" | "filesystem" | "browser" | "human_review";

export type ToolInput = {
  nodeId: string;
  label: string;
  description: string;
  tool: ToolName;
  context: string;         // accumulated outputs from prior nodes
  taskId: string;
  modelProfile: ModelProfile | null;
  personaSystemPrompt: string;
};

const WORKSPACE_ROOT = "C:\\bizcore\\workspace";

// ── AI Tool ──────────────────────────────────────────────────────────────────

export async function runAiTool(input: ToolInput): Promise<string> {
  const messages: ChatMessage[] = [
    {
      role: "system",
      content: input.personaSystemPrompt ||
        "You are a business AI assistant executing a specific task step.",
    },
    {
      role: "user",
      content: `TASK STEP: ${input.label}

STEP INSTRUCTIONS: ${input.description}

CONTEXT FROM PREVIOUS STEPS:
${input.context || "(no prior steps)"}

Execute this step. Produce concrete output — drafted text, analysis, a structured document, or a clear summary. Be specific and complete.`,
    },
  ];
  return generateText(messages, input.modelProfile);
}

// ── Search Tool ───────────────────────────────────────────────────────────────

export async function runSearchTool(input: ToolInput): Promise<string> {
  // Build a focused search query from the step description
  const queryMessages: ChatMessage[] = [
    {
      role: "user",
      content: `Convert this task step description into a short, precise search query (max 8 words, no quotes):
Step: ${input.description}
Context hint: ${input.context.slice(0, 300)}
Return only the search query string.`,
    },
  ];
  const rawQuery = (await generateText(queryMessages, input.modelProfile)).trim().slice(0, 100);
  const query = rawQuery || input.label;

  const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "BizCore/1.0" },
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json()) as {
      AbstractText?: string;
      AbstractURL?: string;
      RelatedTopics?: { Text?: string; FirstURL?: string }[];
      Results?: { Text?: string; FirstURL?: string }[];
    };

    const parts: string[] = [`Search query: "${query}"`, ""];

    if (data.AbstractText) {
      parts.push(`Summary: ${data.AbstractText}`);
      if (data.AbstractURL) parts.push(`Source: ${data.AbstractURL}`);
      parts.push("");
    }

    const topics = (data.RelatedTopics ?? [])
      .slice(0, 6)
      .map(t => t.Text)
      .filter((t): t is string => !!t);

    if (topics.length) {
      parts.push("Related information:");
      topics.forEach(t => parts.push(`• ${t}`));
    }

    const results = (data.Results ?? []).slice(0, 3);
    if (results.length) {
      parts.push("");
      parts.push("Direct results:");
      results.forEach(r => r.Text && parts.push(`• ${r.Text}${r.FirstURL ? ` — ${r.FirstURL}` : ""}`));
    }

    const output = parts.join("\n").trim();
    return output || `No results found for: "${query}"`;
  } catch (err) {
    return `Search failed for "${query}": ${String(err)}. Proceeding with available context.`;
  }
}

// ── Filesystem Tool ───────────────────────────────────────────────────────────

export async function runFilesystemTool(input: ToolInput): Promise<string> {
  const taskDir = path.join(WORKSPACE_ROOT, input.taskId);
  fs.mkdirSync(taskDir, { recursive: true });

  const slug = input.label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);

  const filename = `${String(input.nodeId).slice(-4)}_${slug}.md`;
  const filepath = path.join(taskDir, filename);

  const content = `# ${input.label}\n\n${input.context}\n`;
  fs.writeFileSync(filepath, content, "utf-8");

  return `Saved: ${filename}\nPath: ${filepath}\nSize: ${content.length} characters`;
}

// ── Browser Tool ──────────────────────────────────────────────────────────────

export async function runBrowserTool(input: ToolInput): Promise<string> {
  // Extract URL from context or description
  const urlMatch = (input.context + " " + input.description).match(/https?:\/\/[^\s"'<>]+/);
  const targetUrl = urlMatch?.[0];

  // Try Playwright first (optional dependency)
  try {
    // Use eval so the bundler's static resolver never sees the string "playwright"
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pw = (() => { try { return (eval("require") as NodeRequire)("playwright") as any; } catch { return null; } })();
    if (!pw) throw new Error("playwright not installed");

    const browser = await pw.chromium.launch({ headless: true });
    const page = await browser.newPage();
    await page.setExtraHTTPHeaders({ "User-Agent": "Mozilla/5.0 BizCore/1.0" });

    if (targetUrl) {
      await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 15000 });
    } else {
      await browser.close();
      return "Browser tool: no URL found in context to navigate to.";
    }

    const text = await page.evaluate(() => document.body.innerText) as string;
    await browser.close();

    return `Page content from ${targetUrl}:\n\n${text.slice(0, 3000)}`;
  } catch {
    // Playwright not available — fall back to simple HTTP fetch
    if (targetUrl) {
      try {
        const res = await fetch(targetUrl, {
          headers: { "User-Agent": "Mozilla/5.0 BizCore/1.0" },
          signal: AbortSignal.timeout(10000),
        });
        const html = await res.text();
        const stripped = html
          .replace(/<script[\s\S]*?<\/script>/gi, "")
          .replace(/<style[\s\S]*?<\/style>/gi, "")
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 3000);
        return `Fetched content from ${targetUrl} (plain HTTP):\n\n${stripped}`;
      } catch (fetchErr) {
        return `Browser/fetch failed for ${targetUrl}: ${String(fetchErr)}\n\nInstall Playwright for full browser automation: npm install playwright && npx playwright install chromium`;
      }
    }
    return "Browser tool: no URL found in context. Install Playwright for browser automation: npm install playwright && npx playwright install chromium";
  }
}
