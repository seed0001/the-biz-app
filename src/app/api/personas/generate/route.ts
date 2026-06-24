import { NextRequest, NextResponse } from "next/server";
import { generatePersonaDraft } from "@/lib/ai";

export async function POST(req: NextRequest) {
  const { role, employee } = await req.json();
  if (!role) return NextResponse.json({ error: "role required" }, { status: 400 });
  const draft = await generatePersonaDraft(role, employee);
  return NextResponse.json(draft);
}
