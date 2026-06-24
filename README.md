# BizCore

An AI-powered local business management suite. Run your entire business — HR, payroll, CRM, finance, compliance, and a team of AI personas — from a single app that lives entirely on your machine. No cloud subscriptions. No SaaS. Your data stays local.

---

## What It Does

BizCore gives you a full operational stack for a small business, backed by AI that knows your actual business context. Fill in your business profile once and the AI adapts every response to your industry, stage, entity type, and location.

| Module | Path | Purpose |
|---|---|---|
| Dashboard | `/dashboard` | KPIs, alerts, compliance summary, low stock warnings |
| HR | `/hr` | Employees, pay types, roles, status |
| Payroll | `/payroll` | Run payroll, tax estimates, pay stubs |
| Inventory | `/inventory` | Products, stock levels, reorder alerts, margin tracking |
| CRM | `/crm` | Customers and deal pipeline |
| Finance | `/finance` | Invoices, expenses, revenue overview |
| Compliance | `/compliance` | AI-generated filing and license checklist per state/entity |
| Personas | `/personas` | AI team members with distinct identities, model routing, and skills |
| Workflows | `/workflows` | Assign tasks to personas; they plan and execute using a DAG engine |
| AI Assistant | `/ai` | Chat with your full business context through any persona |
| Settings | `/settings` | Business profile, API keys, provider config |

---

## Quick Start

**Double-click `launch.bat`** — starts the dev server and opens the browser.

Or manually:
```bash
npm install
npm run dev
```
Then open http://localhost:3000

First launch takes you to the onboarding wizard. Enter your industry, stage, entity type, and state — the AI generates your compliance checklist from there.

---

## AI Providers

BizCore supports two AI backends. You can use either or both.

### OpenRouter (cloud)
Access to 200+ models — GPT-4o, Claude, Gemini, Llama, Mistral, and more.

Get a key at https://openrouter.ai/keys and paste it in **Settings → Providers**.

### Ollama (local)
Run models fully on your machine. No API key, no internet required.

1. Install Ollama: https://ollama.com
2. Pull a model: `ollama pull llama3`
3. Ollama runs on `http://localhost:11434` by default — BizCore detects it automatically.

### Fallback behavior
When no persona model is set, BizCore falls back automatically based on the order you configure in Settings → Providers (Ollama first or OpenRouter first).

---

## Persona System

Each persona is a distinct AI identity with its own:
- Name, role, tone, communication style, and risk appetite
- AI model (any OpenRouter model or local Ollama model)
- Skill set (what domains and actions they're allowed to handle)
- Avatar (image uploaded per persona)

Personas are not just prompt templates. Each one routes through its own model profile, uses its own system prompt, and executes tasks through the workflow engine with tool access.

### Workflow Engine
When you assign a task to a persona, it:
1. Plans a DAG (directed acyclic graph) of steps
2. Executes each step using the right tool: AI generation, web search, file write, or browser fetch
3. Pauses at a `human_review` node for your approval
4. You approve or cancel — nothing ships without sign-off

---

## Configuration

All config lives outside the project to avoid Windows path issues:

| What | Path |
|---|---|
| Database | `C:\bizcore\dev.db` |
| Provider config | `C:\bizcore\config.json` |
| Workflow output files | `C:\bizcore\workspace\` |

The `.env` file at the project root can override the config file:
```
OPENROUTER_API_KEY=sk-or-v1-...
DATABASE_URL=file:C:/bizcore/dev.db
```
Environment variables always take priority over the Settings UI.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript, Turbopack) |
| Database | SQLite via Prisma 7 + `@prisma/adapter-libsql` |
| AI routing | Provider-agnostic engine — OpenRouter and Ollama |
| Web search | DuckDuckGo Instant Answer API (no key required) |
| Browser automation | Playwright (optional — gracefully degrades to HTTP fetch) |
| Styling | Custom CSS with dark theme |

---

## Project Structure

```
bizcore/
├── prisma/
│   ├── schema.prisma          # Full data model
│   └── migrations/            # Migration history
├── src/
│   ├── app/
│   │   ├── api/               # All REST endpoints
│   │   │   ├── business/
│   │   │   ├── config/        # Provider config + connectivity tests
│   │   │   ├── models/        # Fetch available models per provider
│   │   │   ├── personas/      # CRUD + skills + field regeneration
│   │   │   ├── workflows/     # Task planning + execution + approval
│   │   │   └── ...            # HR, payroll, CRM, finance, compliance
│   │   ├── ai/                # AI assistant page
│   │   ├── personas/          # Persona editor (model, skills, avatar)
│   │   ├── workflows/         # DAG viewer + task management
│   │   ├── settings/          # Business profile + provider settings
│   │   └── ...                # Dashboard, HR, CRM, etc.
│   ├── components/
│   │   ├── AppShell.tsx       # Layout wrapper
│   │   └── Sidebar.tsx        # Navigation
│   └── lib/
│       ├── ai.ts              # High-level AI helpers (persona-aware)
│       ├── config.ts          # Provider config read/write
│       ├── model-engine.ts    # OpenRouter + Ollama transport layer
│       ├── persona.ts         # Persona prompt construction
│       ├── tools.ts           # Tool implementations (AI, search, fs, browser)
│       ├── workflow-engine.ts # DAG planning + execution loop
│       ├── prisma.ts          # DB client singleton
│       └── utils.ts           # Formatting helpers
├── launch.bat                 # One-click start script
└── README.md
```

---

## Database Schema (summary)

- `Business` — single business profile
- `Employee` — staff records
- `Product` — inventory
- `Customer` + `Deal` — CRM
- `Invoice` + `Expense` — finance
- `ComplianceItem` — generated checklist
- `PayrollRun` + `PayrollEntry` — payroll history
- `Persona` — AI identity with model profile + avatar fields
- `PersonaSkill` — skill definitions per persona
- `WorkflowTask` — DAG task with nodes/edges stored as JSON

---

## Docs

See the `/docs` folder for deeper dives:

- [Architecture](docs/ARCHITECTURE.md) — how the layers connect
- [Persona System](docs/PERSONAS.md) — building and using AI personas
- [Workflow Engine](docs/WORKFLOWS.md) — how task planning and execution works
- [Provider Setup](docs/PROVIDERS.md) — OpenRouter and Ollama configuration
