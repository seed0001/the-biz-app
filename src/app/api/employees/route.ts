import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json([]);
  const employees = await prisma.employee.findMany({
    where: { businessId: business.id },
    include: { department: true },
    orderBy: { lastName: "asc" },
  });
  return NextResponse.json(employees);
}

export async function POST(req: NextRequest) {
  const data = await req.json();
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json({ error: "No business" }, { status: 404 });
  const employee = await prisma.employee.create({
    data: { ...data, businessId: business.id },
  });
  return NextResponse.json(employee);
}
