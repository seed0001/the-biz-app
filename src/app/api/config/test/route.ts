import { NextRequest, NextResponse } from "next/server";
import { effectiveOpenRouterKey, effectiveOllamaBase } from "@/lib/config";

export async function GET(req: NextRequest) {
  const provider = req.nextUrl.searchParams.get("provider");

  if (provider === "openrouter") {
    const key = effectiveOpenRouterKey();
    if (!key) {
      return NextResponse.json({ ok: false, error: "No API key configured" });
    }
    try {
      const res = await fetch("https://openrouter.ai/api/v1/auth/key", {
        headers: { Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) {
        return NextResponse.json({ ok: false, error: `HTTP ${res.status} — key may be invalid` });
      }
      const data = await res.json() as { data?: { label?: string; usage?: number; limit?: number } };
      return NextResponse.json({
        ok: true,
        label: data.data?.label ?? "valid key",
        usage: data.data?.usage,
        limit: data.data?.limit,
      });
    } catch (err) {
      return NextResponse.json({ ok: false, error: String(err) });
    }
  }

  if (provider === "ollama") {
    const base = effectiveOllamaBase();
    try {
      const res = await fetch(`${base}/api/tags`, {
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) {
        return NextResponse.json({ ok: false, error: `Ollama returned HTTP ${res.status}` });
      }
      const data = await res.json() as { models?: { name: string }[] };
      const models = (data.models ?? []).map(m => m.name);
      return NextResponse.json({ ok: true, modelCount: models.length, models: models.slice(0, 10) });
    } catch (err) {
      return NextResponse.json({
        ok: false,
        error: `Cannot reach Ollama at ${base}. Is it running? Start with: ollama serve`,
      });
    }
  }

  return NextResponse.json({ error: "provider param required (openrouter | ollama)" }, { status: 400 });
}
