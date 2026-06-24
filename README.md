# Business Suite

An AI-powered business management platform. Enter your business information and it takes you from there — flagging missing info, generating compliance requirements, and advising on next steps across every department.

## Modules

| Module | Path | What it does |
|---|---|---|
| Command Center | `/dashboard` | KPIs, alerts, low stock, compliance summary |
| HR | `/hr` | Employees, pay types, status |
| Payroll | `/payroll` | Run payroll, auto tax calculations, pay stubs |
| Inventory | `/inventory` | Products, stock levels, reorder alerts, margin |
| CRM | `/crm` | Customers, deal pipeline with stages |
| Finance | `/finance` | Invoices, expenses, revenue summary |
| Compliance | `/compliance` | AI-generated filing/license checklist for your state and entity type |
| AI Assistant | `/ai` | Chat with full context of your business data |
| Settings | `/settings` | Business profile — EIN, entity type, location, contact |

## Quick Start

**Double-click `launch.bat`** — starts the server and opens your browser automatically.

Or run manually:
```
npm run dev
```
Then open http://localhost:3000

## First-Time Setup

1. Launch the app — you'll be taken to the onboarding wizard
2. Enter your industry, stage, entity type, and state
3. Click **Launch my suite** — the AI generates your compliance checklist
4. Go to `/settings` to fill in your EIN and other details as you have them

## AI Features

The AI Assistant (`/ai`) has full context of your business — employees, deals, invoices, compliance items. Ask it anything:

- "What do I need to do to hire my first employee in Texas?"
- "Which compliance items are most urgent?"
- "Give me a 90-day action plan"

**Requires an Anthropic API key.** Add it to `.env`:
```
ANTHROPIC_API_KEY=sk-ant-...
```

## Tech Stack

- **Next.js 16** (App Router, TypeScript)
- **Prisma 7** + SQLite via libsql adapter
- **Anthropic Claude** (`claude-sonnet-4-6`) for AI features
- **Tailwind CSS** for styling

## Database

The SQLite database lives at `C:\bizcore\dev.db` (outside the project to avoid path issues with spaces in the folder name).

To apply schema changes after editing `prisma/schema.prisma`:
```
npx prisma migrate dev --name your-change
```

## Project Structure

```
src/
  app/
    api/          — REST endpoints (business, employees, payroll, etc.)
    dashboard/    — Command center
    hr/           — Human resources
    payroll/      — Payroll runs
    inventory/    — Products & stock
    crm/          — Customers & deals
    finance/      — Invoices & expenses
    compliance/   — AI compliance checklist
    ai/           — AI assistant chat
    settings/     — Business profile
    onboarding/   — First-time setup wizard
  components/
    AppShell.tsx  — Layout wrapper with sidebar
    Sidebar.tsx   — Navigation
  lib/
    prisma.ts     — Database client
    ai.ts         — Anthropic integration
    utils.ts      — Formatting helpers
prisma/
  schema.prisma   — Database schema
  migrations/     — Migration history
```
