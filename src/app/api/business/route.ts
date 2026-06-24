import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const business = await prisma.business.findFirst();
  return NextResponse.json(business);
}

export async function POST(req: NextRequest) {
  const data = await req.json();
  const existing = await prisma.business.findFirst();
  if (existing) {
    const updated = await prisma.business.update({
      where: { id: existing.id },
      data,
    });
    return NextResponse.json(updated);
  }
  const created = await prisma.business.create({ data });
  return NextResponse.json(created);
}
