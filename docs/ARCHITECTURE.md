# Architecture

BizCore is a Next.js 16 App Router application running entirely on your local machine. There is no remote backend, no managed database, and no third-party auth. Everything runs in one process.

---

## Data Flow

```
Browser (React pages)
    ↕ fetch()
Next.js API Routes  (src/app/api/**/route.ts)
    ↕ Prisma client
SQLite database     (C:\bizcore\dev.db)

API Routes also call:
    src/lib/ai.ts              → persona-aware AI helpers
    src/lib/model-engine.ts    → OpenRouter / Ollama transport
    src/lib/workflow-engine.ts → DAG planning + execution
    src/lib/tools.ts           → real-world tool execution
```

---

## Key Design Decisions

### Single database file outside the project
The project lives at `C:\Users\travi\OneDrive\Desktop\New folder (48)\bizcore\`. Windows + libsql + spaces in path = broken. All runtime files live at `C:\bizcore\` — no spaces, no problems.

```
C:\bizcore\
  dev.db          ← SQLite database
  config.json     ← provider API keys + settings
  workspace\      ← workflow output files
```

### Provider-agnostic AI layer
`src/lib/model-engine.ts` is the only file that knows about OpenRouter or Ollama. Everything above it just calls `generateText(messages, modelProfile)`. This means swapping providers, adding new ones, or changing fallback behavior is a one-file change.

```
ai.ts               ← high-level: persona prompts, field generation
  └─ model-engine.ts ← transport: OpenRouter | Ollama | fallback chain
       └─ config.ts  ← key + URL resolution (env vars > config file)
```

### Config layering
Provider config has two layers:
1. **Config file** (`C:\bizcore\config.json`) — written by the Settings UI
2. **Environment variables** (`.env`) — always take priority

`effectiveOpenRouterKey()` and `effectiveOllamaBase()` in `config.ts` implement this: check env var first, fall back to config file.

### No streaming — poll instead
Workflow execution can take 30+ seconds. Rather than hold an HTTP connection open (which breaks in serverless and is hard to reason about), the POST to `/api/workflows` fires the plan+execute loop async and returns immediately. The client polls `GET /api/workflows/:id` every 2.5 seconds.

### Human-in-the-loop by design
Every workflow DAG ends at a `human_review` node. The engine stops there and sets status to `awaiting_approval`. Nothing is shipped, filed, sent, or published until the user clicks Approve.

---

## Module Map

```
src/app/api/
  business/         GET + POST  — single business record
  config/           GET + POST  — provider config (keys masked on GET)
  config/test/      GET         — live connectivity test per provider
  models/           GET         — fetch available models from a provider
  personas/         GET + POST  — list + create personas
  personas/[id]/    GET + PUT + DELETE
  personas/[id]/regenerate/    POST  — regenerate a specific field
  personas/[id]/skills/        GET + POST
  personas/[id]/skills/[sid]/  PUT + DELETE
  workflows/        GET + POST  — list + create workflow tasks
  workflows/[id]/   GET + DELETE
  workflows/[id]/execute/      POST  — re-trigger execution
  workflows/[id]/approve/      POST  — approve and complete
  workflows/[id]/cancel/       POST  — cancel task
  employees/        GET + POST
  employees/[id]/   GET + PUT + DELETE
  customers/        GET + POST
  deals/            GET + POST
  invoices/         GET + POST
  expenses/         GET + POST
  products/         GET + POST
  products/[id]/    PUT + DELETE
  payroll/          GET + POST
  compliance/       GET + POST
  compliance/[id]/  PUT + DELETE
  dashboard/        GET  — aggregated KPIs
  ai/               GET + POST  — chat with persona routing
```

---

## Prisma Schema (abbreviated)

```prisma
Business       — profile, industry, entity, legal, contact
Employee       — name, role, payType, status, salary
Product        — sku, price, stock, reorderPoint, cost, margin
Customer       — name, company, email, phone, stage
Deal           — customerId, title, value, stage, probability
Invoice        — customerId, amount, status, dueDate
Expense        — category, amount, date, vendor
ComplianceItem — title, category, status, dueDate, notes
PayrollRun     — period, status → entries[]
PayrollEntry   — employeeId, gross, taxes, net

Persona        — identity fields + model profile fields + avatar fields
PersonaSkill   — personaId, name, category, capabilities, executionMode
WorkflowTask   — businessId, personaId, title, status, nodes(JSON), edges(JSON)
```

---

## Adding a New Module

1. Add model(s) to `prisma/schema.prisma`
2. Run `npx prisma migrate dev --name module-name`
3. Run `npx prisma generate`
4. Create `src/app/api/your-module/route.ts`
5. Create `src/app/your-module/page.tsx`
6. Add nav entry to `src/components/Sidebar.tsx`
