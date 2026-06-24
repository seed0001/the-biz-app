import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const task = await prisma.workflowTask.update({
    where: { id },
    data: { status: "cancelled", updatedAt: new Date() },
  });
  return NextResponse.json(task);
}
