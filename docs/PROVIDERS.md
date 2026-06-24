# Provider Setup

BizCore uses a provider-agnostic AI layer. You can run entirely on local models via Ollama, entirely on cloud models via OpenRouter, or mix both — some personas on cloud, some local.

---

## OpenRouter

OpenRouter is a single API that gives you access to 200+ models from OpenAI, Anthropic, Google, Meta, Mistral, and others. You pay per token, billed through OpenRouter — not directly to the model providers.

### Setup

1. Create an account at https://openrouter.ai
2. Go to https://openrouter.ai/keys and generate an API key
3. In BizCore: **Settings → Providers → OpenRouter → API Key**
4. Paste your key and click **Save All**
5. Click **Test** to verify the connection

### What you can do with it

- Use GPT-4o, Claude, Gemini, Llama 3, Mistral, and hundreds more
- Assign any model to any persona individually
- Use cheaper models for routine tasks, stronger models for complex ones

### Cost

OpenRouter charges per token. Rough reference:
- `openai/gpt-4o-mini` — ~$0.15 per 1M input tokens (very cheap)
- `openai/gpt-4o` — ~$2.50 per 1M input tokens
- `anthropic/claude-sonnet-4-5` — ~$3 per 1M input tokens

For most small-business usage (a few dozen workflow runs per day), you're looking at cents per day on mid-tier models.

### Security

Your API key is stored in `C:\bizcore\config.json`. It is never returned to the browser in plaintext — the Settings page shows only a masked version (`sk-or-v1-****xxxx`). If you set `OPENROUTER_API_KEY` in `.env`, that always takes priority and is never written to the config file.

---

## Ollama

Ollama lets you run open-source language models locally. No API key, no internet required, no per-token cost. Everything runs on your GPU (or CPU).

### Setup

1. Download and install Ollama: https://ollama.com
2. Open a terminal and pull a model:
   ```bash
   ollama pull llama3
   ```
3. Ollama starts automatically and listens on `http://localhost:11434`
4. In BizCore: **Settings → Providers → Ollama → Check** — it should show connected + your installed models

### Recommended models

| Model | Size | Good for |
|---|---|---|
| `llama3` | 4.7GB | General use, solid reasoning |
| `mistral` | 4.1GB | Fast, good at structured output |
| `gemma2` | 5.4GB | Strong at following instructions |
| `phi3` | 2.3GB | Lightweight, fast on CPU |
| `llama3:70b` | 40GB | High quality, needs a good GPU |

You can run multiple models. BizCore shows all installed models in the persona model dropdown and in the provider test panel.

### Changing the Ollama URL

If Ollama runs on a different machine or port, update it in **Settings → Providers → Ollama Base URL**. The default is `http://localhost:11434`.

You can also set it via environment variable:
```
OLLAMA_BASE_URL=http://192.168.1.5:11434
```
(This is not a built-in env var in BizCore — add it to `config.ts` if needed.)

---

## Fallback Order

When a workflow or system call has no persona model set, BizCore uses a fallback chain.

**Ollama first (default):**
- Try Ollama → if unavailable or no models installed, try OpenRouter

**OpenRouter first:**
- Try OpenRouter → if no API key or request fails, try Ollama

Set your preference in **Settings → Providers → Fallback Behavior**.

---

## Per-Persona Model Assignment

Each persona can use a different model. In the persona editor:

1. Go to **Model** tab
2. Select provider (OpenRouter or Ollama)
3. Select model from the live dropdown
4. Optionally override temperature and max tokens
5. Save the persona

When that persona handles a chat message or executes a workflow step, it uses its own model — not the global default.

---

## Config File

Provider settings are stored at `C:\bizcore\config.json`:

```json
{
  "openrouter": {
    "apiKey": "sk-or-v1-...",
    "defaultModel": "openai/gpt-4o-mini"
  },
  "ollama": {
    "baseUrl": "http://localhost:11434",
    "defaultModel": "llama3"
  },
  "system": {
    "fallbackOrder": "ollama-first"
  }
}
```

You can edit this file directly, but the Settings UI is the safer way to do it.

---

## Environment Variable Overrides

These env vars in `.env` take priority over the config file:

```
OPENROUTER_API_KEY=sk-or-v1-...
DATABASE_URL=file:C:/bizcore/dev.db
```

Useful for scripted deployments or if you don't want the key in `config.json`.
