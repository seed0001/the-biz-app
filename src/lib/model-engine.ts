// Provider-agnostic AI engine. All LLM calls go through generateText().
// Persona identity lives in persona.ts. This file is purely about routing + transport.

import { effectiveOpenRouterKey, effectiveOllamaBase, readConfig } from "./config";

export type ModelProvider = "openrouter" | "ollama";

export type ModelProfile = {
  provider: ModelProvider;
  modelId: string;
  modelName?: string | null;
  isLocal: boolean;
  temperature?: number | null;
  maxTokens?: number | null;
  customModel?: string | null;
};

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

const OPENROUTER_BASE = "https://openrouter.ai/api/v1";

function resolveModelId(profile: ModelProfile): string {
  return (profile.customModel ?? "").trim() || profile.modelId;
}

async function callOpenRouter(messages: ChatMessage[], profile: ModelProfile): Promise<string> {
  const apiKey = effectiveOpenRouterKey();
  if (!apiKey) throw new Error("OpenRouter API key not configured. Add it in Settings → Providers.");

  const res = await fetch(`${OPENROUTER_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
      "HTTP-Referer": "http://localhost:3000",
      "X-Title": "BizCore",
    },
    body: JSON.stringify({
      model: resolveModelId(profile),
      messages,
      temperature: profile.temperature ?? 0.7,
      max_tokens: profile.maxTokens ?? 1024,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`OpenRouter ${res.status}: ${body.slice(0, 200)}`);
  }

  const data = await res.json();
  return (data.choices?.[0]?.message?.content ?? "") as string;
}

async function callOllama(messages: ChatMessage[], profile: ModelProfile): Promise<string> {
  const base = effectiveOllamaBase();
  const res = await fetch(`${base}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: resolveModelId(profile),
      messages,
      stream: false,
      options: {
        temperature: profile.temperature ?? 0.7,
        num_predict: profile.maxTokens ?? 1024,
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Ollama ${res.status}: ${body.slice(0, 200)}`);
  }

  const data = await res.json();
  return (data.message?.content ?? "") as string;
}

// For calls with no persona model — respects fallback order from config.
async function generateWithFallback(messages: ChatMessage[]): Promise<string> {
  const cfg = readConfig();
  const ollamaFirst = cfg.system.fallbackOrder !== "openrouter-first";

  async function tryOllama(): Promise<string | null> {
    const models = await fetchModels("ollama").catch(() => [] as { id: string; name: string }[]);
    if (!models.length) return null;
    const modelId = cfg.ollama.defaultModel || models[0].id;
    const profile: ModelProfile = { provider: "ollama", modelId, isLocal: true };
    try { return await callOllama(messages, profile); } catch { return null; }
  }

  async function tryOpenRouter(): Promise<string | null> {
    const key = effectiveOpenRouterKey();
    if (!key) return null;
    const modelId = cfg.openrouter.defaultModel || "openai/gpt-4o-mini";
    const profile: ModelProfile = { provider: "openrouter", modelId, isLocal: false };
    try { return await callOpenRouter(messages, profile); } catch { return null; }
  }

  if (ollamaFirst) {
    const r = await tryOllama();
    if (r !== null) return r;
    const r2 = await tryOpenRouter();
    if (r2 !== null) return r2;
  } else {
    const r = await tryOpenRouter();
    if (r !== null) return r;
    const r2 = await tryOllama();
    if (r2 !== null) return r2;
  }

  throw new Error(
    "No AI provider available. Configure an API key or start Ollama in Settings → Providers."
  );
}

export async function generateText(
  messages: ChatMessage[],
  profile: ModelProfile | null
): Promise<string> {
  if (!profile) return generateWithFallback(messages);

  if (profile.provider === "openrouter") {
    return callOpenRouter(messages, profile);
  }

  if (profile.provider === "ollama") {
    try {
      return await callOllama(messages, profile);
    } catch (e) {
      console.warn("[model-engine] Ollama failed, trying fallback:", e);
      return generateWithFallback(messages);
    }
  }

  throw new Error(`Unknown provider: ${profile.provider}`);
}

// Fetch available models for a provider. Safe — returns [] on any error.
export async function fetchModels(
  provider: ModelProvider
): Promise<{ id: string; name: string }[]> {
  if (provider === "ollama") {
    const base = effectiveOllamaBase();
    try {
      const res = await fetch(`${base}/api/tags`, {
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) return [];
      const data = (await res.json()) as { models?: { name: string; model: string }[] };
      return (data.models ?? []).map(m => ({ id: m.model || m.name, name: m.name }));
    } catch {
      return [];
    }
  }

  if (provider === "openrouter") {
    const apiKey = effectiveOpenRouterKey();
    if (!apiKey) return [];
    try {
      const res = await fetch(`${OPENROUTER_BASE}/models`, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (!res.ok) return [];
      const data = (await res.json()) as { data?: { id: string; name: string }[] };
      return (data.data ?? [])
        .map(m => ({ id: m.id, name: m.name || m.id }))
        .sort((a, b) => a.name.localeCompare(b.name));
    } catch {
      return [];
    }
  }

  return [];
}

// Extract a ModelProfile from a raw Persona DB record (nullable fields).
export function personaModelProfile(persona: {
  modelProvider?: string | null;
  modelId?: string | null;
  modelName?: string | null;
  modelIsLocal?: boolean | null;
  modelTemp?: number | null;
  modelMaxTokens?: number | null;
  modelCustom?: string | null;
}): ModelProfile | null {
  if (!persona.modelProvider || !persona.modelId) return null;
  return {
    provider: persona.modelProvider as ModelProvider,
    modelId: persona.modelId,
    modelName: persona.modelName,
    isLocal: persona.modelIsLocal ?? false,
    temperature: persona.modelTemp,
    maxTokens: persona.modelMaxTokens,
    customModel: persona.modelCustom,
  };
}
