import { NextRequest, NextResponse } from "next/server";
import { readConfig, writeConfig, maskKey } from "@/lib/config";

export async function GET() {
  const cfg = readConfig();
  // Never return the raw key — mask it for display
  return NextResponse.json({
    openrouter: {
      apiKeyMasked: maskKey(cfg.openrouter.apiKey),
      apiKeySet: cfg.openrouter.apiKey.length > 0,
      defaultModel: cfg.openrouter.defaultModel,
    },
    ollama: {
      baseUrl: cfg.ollama.baseUrl,
      defaultModel: cfg.ollama.defaultModel,
    },
    system: {
      fallbackOrder: cfg.system.fallbackOrder,
    },
    // Also note if env var overrides are in play
    envOverrides: {
      openrouterKey: !!process.env.OPENROUTER_API_KEY,
    },
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json() as {
    openrouter?: { apiKey?: string; defaultModel?: string };
    ollama?: { baseUrl?: string; defaultModel?: string };
    system?: { fallbackOrder?: string };
  };

  // Build partial update — only apply fields that were sent
  const update: Parameters<typeof writeConfig>[0] = {} as Parameters<typeof writeConfig>[0];

  if (body.openrouter) {
    update.openrouter = {};
    if (body.openrouter.apiKey !== undefined) {
      update.openrouter.apiKey = body.openrouter.apiKey.trim();
    }
    if (body.openrouter.defaultModel !== undefined) {
      update.openrouter.defaultModel = body.openrouter.defaultModel.trim();
    }
  }

  if (body.ollama) {
    update.ollama = {};
    if (body.ollama.baseUrl !== undefined) {
      update.ollama.baseUrl = body.ollama.baseUrl.trim() || "http://localhost:11434";
    }
    if (body.ollama.defaultModel !== undefined) {
      update.ollama.defaultModel = body.ollama.defaultModel.trim();
    }
  }

  if (body.system?.fallbackOrder) {
    update.system = { fallbackOrder: body.system.fallbackOrder as "ollama-first" | "openrouter-first" };
  }

  writeConfig(update);
  return NextResponse.json({ ok: true });
}
