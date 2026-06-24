# Workflow Engine

The workflow engine lets you assign real tasks to personas and have them execute multi-step work using tools. Every workflow ends with a human approval step — nothing is finalized without your sign-off.

---

## How It Works

1. You describe a task and choose a persona
2. The persona's AI plans a DAG (directed acyclic graph) of steps
3. The engine executes each step using the appropriate tool
4. Steps run in dependency order — parallel steps where possible
5. The last step is always `human_review` — execution pauses here
6. You read the output and either **Approve** or **Cancel**

---

## Task Lifecycle

```
pending
  → running        (planning + execution started)
  → awaiting_approval  (hit human_review node, waiting on you)
  → completed      (you approved)
  → cancelled      (you cancelled, or it errored out)
```

Status updates are stored in the database. The workflow page polls every 2.5 seconds while a task is active.

---

## DAG Structure

A workflow is a set of nodes and edges stored as JSON on the `WorkflowTask` record.

**Node fields:**
```json
{
  "id": "node-1",
  "label": "Research competitors",
  "description": "Find the top 5 competitors in this space and summarize their pricing",
  "tool": "search",
  "dependsOn": []
}
```

**Tools available:**
| Tool | What it does |
|---|---|
| `ai` | Generates text using the persona's model and accumulated context |
| `search` | Queries DuckDuckGo and returns structured results |
| `filesystem` | Writes step output to a markdown file in `C:\bizcore\workspace\{taskId}\` |
| `browser` | Fetches a URL via Playwright (or plain HTTP if Playwright isn't installed) |
| `human_review` | Stops execution, sets status to `awaiting_approval`, presents output to user |

---

## Planning

When a task is created, the persona's AI is asked to produce a DAG as JSON. The prompt includes:
- The task description
- The persona's identity and skills
- A schema for the expected node format

If the AI returns malformed JSON or an invalid plan, the engine falls back to a 4-step default plan: Research → Draft → Review → Human Review.

---

## Execution Loop

The engine runs a topological sort on the nodes and executes them in order. For each node:

1. Gather context — concatenate outputs from all `dependsOn` nodes
2. Dispatch to the right tool
3. Store the output on the node
4. Persist updated nodes to the database
5. Check if the next node is `human_review` — if so, stop and set status to `awaiting_approval`

Execution is fire-and-forget from the API layer. The POST to `/api/workflows` returns immediately; execution runs in the background and the client polls.

---

## Output Files

When a `filesystem` node runs, it writes a markdown file to:
```
C:\bizcore\workspace\{taskId}\{nodeId}_{slug}.md
```

These files accumulate the persona's work product. After approval, they're your deliverables.

---

## Approval

On the Workflows page, tasks in `awaiting_approval` show an approval banner with the final compiled output. Click **Approve** to mark complete or **Cancel** to discard.

You can also re-trigger execution on a stalled task via the Execute button.

---

## Browser Tool

The browser tool tries Playwright first (full headless browser, JavaScript rendered). If Playwright isn't installed, it falls back to a plain HTTP fetch and strips HTML tags.

To install Playwright:
```bash
npm install playwright
npx playwright install chromium
```

---

## Adding Custom Tools

Tools live in `src/lib/tools.ts`. Each is a function that takes a `ToolInput` and returns a `Promise<string>`. Add the tool name to the `ToolName` type and add a case in `workflow-engine.ts` `dispatchTool()`.
