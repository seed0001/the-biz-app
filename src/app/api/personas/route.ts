import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json([]);
  const personas = await prisma.persona.findMany({
    where: { businessId: business.id },
    include: { employee: { select: { firstName: true, lastName: true, title: true } } },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json(personas);
}

export async function POST(req: NextRequest) {
  const data = await req.json();
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json({ error: "No business" }, { status: 404 });
  const persona = await prisma.persona.create({
    data: { ...data, businessId: business.id },
    include: { employee: { select: { firstName: true, lastName: true, title: true } } },
  });
  return NextResponse.json(persona);
}
