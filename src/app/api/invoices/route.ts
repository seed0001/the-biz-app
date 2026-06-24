import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json([]);
  const invoices = await prisma.invoice.findMany({
    where: { businessId: business.id },
    include: { customer: true, items: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(invoices);
}

export async function POST(req: NextRequest) {
  const { items, ...data } = await req.json();
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json({ error: "No business" }, { status: 404 });

  const count = await prisma.invoice.count({ where: { businessId: business.id } });
  const number = `INV-${String(count + 1).padStart(4, "0")}`;

  const invoice = await prisma.invoice.create({
    data: {
      ...data,
      number,
      businessId: business.id,
      items: items ? { create: items } : undefined,
    },
    include: { items: true },
  });
  return NextResponse.json(invoice);
}
