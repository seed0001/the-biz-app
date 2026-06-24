import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const skills = await prisma.personaSkill.findMany({
    where: { personaId: id },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(skills);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await req.json() as Record<string, unknown>;
  const skill = await prisma.personaSkill.create({
    data: { ...data, personaId: id } as Parameters<typeof prisma.personaSkill.create>[0]["data"],
  });
  return NextResponse.json(skill);
}
