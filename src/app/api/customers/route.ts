import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json([]);
  const customers = await prisma.customer.findMany({
    where: { businessId: business.id },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(customers);
}

export async function POST(req: NextRequest) {
  const data = await req.json();
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json({ error: "No business" }, { status: 404 });
  const customer = await prisma.customer.create({
    data: { ...data, businessId: business.id },
  });
  return NextResponse.json(customer);
}
