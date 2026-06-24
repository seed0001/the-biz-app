# Persona System

Personas are AI team members. Each one has a distinct identity, its own AI model, a set of skills, and an avatar. When you chat with a persona or assign it a task, it responds as that character — with its own tone, risk appetite, and communication style — using the model you've chosen for it.

---

## What a Persona Is

A persona is not just a system prompt. It's a full profile:

| Field | Purpose |
|---|---|
| Name, title, role | Who they are |
| Tone, style, risk appetite | How they communicate |
| Archetype | One-word character identity (e.g. "Strategist", "Executor") |
| Background, expertise | What they know |
| Core values | What they optimize for |
| AI model | Which LLM they run on (per-persona, not global) |
| Skills | What tasks they're authorized to execute |
| Avatar | Face shown in chat and meetings |

---

## Creating a Persona

Go to `/personas` and click **New Persona**.

You can:
- **Generate Draft** — AI fills all fields based on a role description
- **Fill manually** — write each field yourself
- **Regenerate any field** — click the refresh icon next to any field to get a new AI suggestion for just that field

After saving, you can edit at any time. Changes to a persona affect all future conversations and tasks — past conversations are unaffected.

---

## Model Routing

Each persona has its own model profile:

- **Provider** — OpenRouter (cloud) or Ollama (local)
- **Model** — chosen from a live dropdown of available models
- **Temperature** — how creative/deterministic the responses are (0–2)
- **Max tokens** — response length cap
- **Custom model ID** — override if the model isn't in the dropdown

When a persona sends a message or executes a workflow step, it uses its own model profile. If no model is set, the system falls back to the global default from Settings → Providers.

---

## Skills

Skills define what a persona is allowed to do in a workflow.

Each skill has:
- **Name** — short label
- **Category** — domain (Finance, Legal, Marketing, etc.)
- **Description** — what this skill covers
- **Capabilities** — specific things the persona can do within this skill
- **Required tools** — which workflow tools this skill uses (AI, search, browser, filesystem)
- **Execution mode** — `manual` (needs approval) or `auto` (runs without stopping)

Skills are informational guides for the workflow planner. When planning a DAG, the AI considers the persona's skill list to decide what kinds of steps are appropriate.

---

## Avatar

Upload a JPG, PNG, or WEBP image for the persona. Recommended size is 512×512 (square). The image is stored locally and displayed as a circular badge throughout the UI — in chat messages, the AI assistant, workflow task cards, and anywhere the persona appears.

Upload in the persona editor under the **Discord & Avatar** tab (avatar section).

---

## Discord Integration (Structured)

Each persona has a Discord profile for future bot integration:

- **Bot token** — your Discord bot token for this persona
- **Client ID** — bot's application ID (auto-detected after token entry)
- **Guild ID** — server to join (optional)
- **Channel ID** — default channel to post in (optional)
- **Active toggle** — enable/disable the bot

The bot infrastructure is wired into the schema and UI. Full Discord message sending, command handling, and voice participation are designed to be added as a next layer without schema changes.

---

## Using Personas in Chat

Go to `/ai` and select a persona from the dropdown at the top. All messages in that session go through that persona's model and system prompt. The assistant label in the chat shows which persona is responding.

---

## Using Personas in Workflows

When creating a workflow task at `/workflows`, select which persona should handle it. The persona's model, system prompt, and skills are all passed to the workflow engine. The persona plans the DAG, executes each step in its voice, and produces output reflecting its identity.

---

## Persona vs. Global AI

| | Global AI | Persona AI |
|---|---|---|
| Model | Settings → Providers default | Per-persona model profile |
| System prompt | Generic business assistant | Full persona identity |
| Tone | Neutral | Defined by persona archetype |
| Skills | None | Configured per persona |
| Used in | Compliance generation, field regeneration, fallback | Chat, workflows, task execution |
