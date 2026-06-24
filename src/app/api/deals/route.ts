import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json([]);
  const deals = await prisma.deal.findMany({
    where: { businessId: business.id },
    include: { customer: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(deals);
}

export async function POST(req: NextRequest) {
  const data = await req.json();
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json({ error: "No business" }, { status: 404 });
  const deal = await prisma.deal.create({
    data: { ...data, businessId: business.id },
  });
  return NextResponse.json(deal);
}
