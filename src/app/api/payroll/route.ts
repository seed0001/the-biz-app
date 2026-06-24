import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function calculateTaxes(gross: number) {
  const federalTax = gross * 0.12;
  const stateTax = gross * 0.05;
  const socialSec = Math.min(gross * 0.062, 160200 * 0.062);
  const medicare = gross * 0.0145;
  const total = federalTax + stateTax + socialSec + medicare;
  return { federalTax, stateTax, socialSec, medicare, total };
}

export async function GET() {
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json([]);
  const payRuns = await prisma.payRun.findMany({
    where: { businessId: business.id },
    include: { stubs: { include: { employee: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(payRuns);
}

export async function POST(req: NextRequest) {
  const { startDate, endDate, payDate, period } = await req.json();
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json({ error: "No business" }, { status: 404 });

  const employees = await prisma.employee.findMany({
    where: { businessId: business.id, status: "active" },
  });

  const stubs = employees.map((emp) => {
    const gross = emp.payType === "salary"
      ? (emp.salary || 0) / 24
      : (emp.payRate || 0) * 80;
    const taxes = calculateTaxes(gross);
    return {
      employeeId: emp.id,
      grossPay: gross,
      federalTax: taxes.federalTax,
      stateTax: taxes.stateTax,
      socialSec: taxes.socialSec,
      medicare: taxes.medicare,
      netPay: gross - taxes.total,
    };
  });

  const totalGross = stubs.reduce((s, x) => s + x.grossPay, 0);
  const totalTax = stubs.reduce((s, x) => s + x.federalTax + x.stateTax + x.socialSec + x.medicare, 0);

  const payRun = await prisma.payRun.create({
    data: {
      businessId: business.id,
      period,
      startDate,
      endDate,
      payDate,
      totalGross,
      totalNet: totalGross - totalTax,
      totalTax,
      stubs: { create: stubs },
    },
    include: { stubs: { include: { employee: true } } },
  });

  return NextResponse.json(payRun);
}
