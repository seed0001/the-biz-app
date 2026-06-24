import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; skillId: string }> }
) {
  const { skillId } = await params;
  await prisma.personaSkill.delete({ where: { id: skillId } });
  return NextResponse.json({ ok: true });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; skillId: string }> }
) {
  const { skillId } = await params;
  const data = await req.json() as Record<string, unknown>;
  const skill = await prisma.personaSkill.update({
    where: { id: skillId },
    data: data as Parameters<typeof prisma.personaSkill.update>[0]["data"],
  });
  return NextResponse.json(skill);
}
