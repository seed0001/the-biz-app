import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateComplianceItems } from "@/lib/ai";

export async function GET() {
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json([]);
  const items = await prisma.complianceItem.findMany({
    where: { businessId: business.id },
    orderBy: { dueDate: "asc" },
  });
  return NextResponse.json(items);
}

export async function POST() {
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json({ error: "No business" }, { status: 404 });

  // Delete old AI-generated items and regenerate
  await prisma.complianceItem.deleteMany({
    where: { businessId: business.id, aiGenerated: true },
  });

  const rawItems = await generateComplianceItems(business.id);
  const created = await prisma.complianceItem.createMany({
    data: (rawItems as Record<string, unknown>[]).map(item => ({
      title: String(item.title ?? ""),
      description: item.description ? String(item.description) : null,
      category: String(item.category ?? "registration"),
      dueDate: item.dueDate ? String(item.dueDate) : null,
      formNumber: item.formNumber ? String(item.formNumber) : null,
      agency: item.agency ? String(item.agency) : null,
      notes: item.notes ? String(item.notes) : null,
      businessId: business.id,
      aiGenerated: true,
    })),
  });

  return NextResponse.json({ created: created.count });
}
