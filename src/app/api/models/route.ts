import { NextRequest, NextResponse } from "next/server";
import { fetchModels, type ModelProvider } from "@/lib/model-engine";

export async function GET(req: NextRequest) {
  const provider = req.nextUrl.searchParams.get("provider") as ModelProvider | null;
  if (!provider || !["openrouter", "ollama"].includes(provider)) {
    return NextResponse.json({ error: "provider must be openrouter or ollama" }, { status: 400 });
  }
  const models = await fetchModels(provider);
  return NextResponse.json(models);
}
