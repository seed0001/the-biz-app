import { NextRequest, NextResponse } from "next/server";
import { askAI } from "@/lib/ai";
import { prisma } from "@/lib/prisma";
import type { PersonaData } from "@/lib/persona";

export async function POST(req: NextRequest) {
  const { message, module, personaId } = await req.json();
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json({ error: "No business found" }, { status: 404 });

  let persona: PersonaData | null = null;
  if (personaId) {
    const found = await prisma.persona.findUnique({
      where: { id: personaId },
      include: { employee: { select: { firstName: true, lastName: true, title: true } } },
    });
    if (found) persona = found as PersonaData;
  }

  const reply = await askAI(business.id, message, module, persona);
  return NextResponse.json({ reply });
}

export async function GET() {
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json([]);
  const messages = await prisma.aiMessage.findMany({
    where: { businessId: business.id },
    orderBy: { createdAt: "asc" },
    take: 100,
  });
  return NextResponse.json(messages);
}
