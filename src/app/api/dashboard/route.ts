import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json(null);

  const [
    employeeCount,
    activeDeals,
    pendingInvoices,
    lowStockProducts,
    recentExpenses,
    compliancePending,
  ] = await Promise.all([
    prisma.employee.count({ where: { businessId: business.id, status: "active" } }),
    prisma.deal.aggregate({
      where: { businessId: business.id, stage: { notIn: ["closed_won", "closed_lost"] } },
      _sum: { value: true },
      _count: true,
    }),
    prisma.invoice.aggregate({
      where: { businessId: business.id, status: { in: ["sent", "overdue"] } },
      _sum: { total: true },
      _count: true,
    }),
    prisma.product.count({
      where: { businessId: business.id, active: true, stock: { lte: prisma.product.fields.minStock } },
    }).catch(() => 0),
    prisma.expense.aggregate({
      where: { businessId: business.id },
      _sum: { amount: true },
    }),
    prisma.complianceItem.count({
      where: { businessId: business.id, status: "pending" },
    }),
  ]);

  return NextResponse.json({
    business,
    kpis: {
      employees: employeeCount,
      pipelineValue: activeDeals._sum.value || 0,
      openDeals: activeDeals._count,
      receivables: pendingInvoices._sum.total || 0,
      unpaidInvoices: pendingInvoices._count,
      lowStock: lowStockProducts,
      totalExpenses: recentExpenses._sum.amount || 0,
      compliancePending,
    },
  });
}
