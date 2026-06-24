// Local provider config stored at C:\bizcore\config.json.
// env vars take priority; this file is the fallback and the UI-writable layer.

import fs from "fs";

export const CONFIG_PATH = "C:\\bizcore\\config.json";

export type ProviderConfig = {
  openrouter: {
    apiKey: string;
    defaultModel: string;
  };
  ollama: {
    baseUrl: string;
    defaultModel: string;
  };
  system: {
    fallbackOrder: "ollama-first" | "openrouter-first";
  };
};

export const CONFIG_DEFAULTS: ProviderConfig = {
  openrouter: {
    apiKey: "",
    defaultModel: "openai/gpt-4o-mini",
  },
  ollama: {
    baseUrl: "http://localhost:11434",
    defaultModel: "",
  },
  system: {
    fallbackOrder: "ollama-first",
  },
};

export function readConfig(): ProviderConfig {
  try {
    const raw = fs.readFileSync(CONFIG_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<ProviderConfig>;
    return {
      openrouter: { ...CONFIG_DEFAULTS.openrouter, ...parsed.openrouter },
      ollama:     { ...CONFIG_DEFAULTS.ollama,     ...parsed.ollama },
      system:     { ...CONFIG_DEFAULTS.system,     ...parsed.system },
    };
  } catch {
    return { ...CONFIG_DEFAULTS };
  }
}

type DeepPartial<T> = { [K in keyof T]?: Partial<T[K]> };

export function writeConfig(updates: DeepPartial<ProviderConfig>): void {
  const current = readConfig();
  const next: ProviderConfig = {
    openrouter: { ...current.openrouter, ...updates.openrouter },
    ollama:     { ...current.ollama,     ...updates.ollama },
    system:     { ...current.system,     ...updates.system },
  };
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2), "utf-8");
}

// Mask an API key for display — show provider prefix + last 4 chars.
export function maskKey(key: string): string {
  if (!key || key.length < 8) return key ? "****" : "";
  return key.slice(0, 8) + "****" + key.slice(-4);
}

// Effective values — env vars win over config file.
export function effectiveOpenRouterKey(): string {
  return process.env.OPENROUTER_API_KEY || readConfig().openrouter.apiKey;
}

export function effectiveOllamaBase(): string {
  return readConfig().ollama.baseUrl || CONFIG_DEFAULTS.ollama.baseUrl;
}
