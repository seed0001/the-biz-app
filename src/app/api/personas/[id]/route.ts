import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const persona = await prisma.persona.findUnique({
      where: { id },
      include: { employee: { select: { firstName: true, lastName: true, title: true } } },
    });
    if (!persona) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(persona);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const data = await req.json();
    const persona = await prisma.persona.update({
      where: { id },
      data: { ...data, updatedAt: new Date() },
      include: { employee: { select: { firstName: true, lastName: true, title: true } } },
    });
    return NextResponse.json(persona);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await prisma.persona.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
