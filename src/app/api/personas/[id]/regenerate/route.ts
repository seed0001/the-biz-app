import { NextRequest, NextResponse } from "next/server";
import { regeneratePersonaField } from "@/lib/ai";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { field } = await req.json();
  if (!field) return NextResponse.json({ error: "field required" }, { status: 400 });

  const persona = await prisma.persona.findUnique({ where: { id } });
  if (!persona) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const newValue = await regeneratePersonaField(field, persona as Record<string, unknown>);
  const updated = await prisma.persona.update({
    where: { id },
    data: { [field]: newValue, updatedAt: new Date() },
  });
  return NextResponse.json({ field, value: newValue, persona: updated });
}
