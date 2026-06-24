import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { planWorkflow, executeWorkflow } from "@/lib/workflow-engine";

export async function GET() {
  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json([]);
  const workflows = await prisma.workflowTask.findMany({
    where: { businessId: business.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(workflows);
}

export async function POST(req: NextRequest) {
  const { request, personaId } = await req.json() as { request: string; personaId?: string };
  if (!request?.trim()) return NextResponse.json({ error: "request required" }, { status: 400 });

  const business = await prisma.business.findFirst();
  if (!business) return NextResponse.json({ error: "No business" }, { status: 404 });

  const task = await prisma.workflowTask.create({
    data: {
      businessId: business.id,
      personaId: personaId || null,
      title: request.slice(0, 60),
      status: "pending",
    },
  });

  // Plan and execute async (fire-and-forget, client polls)
  void (async () => {
    try {
      await planWorkflow(task.id, request, personaId || null, business.id);
      await executeWorkflow(task.id);
    } catch (err) {
      await prisma.workflowTask.update({
        where: { id: task.id },
        data: { status: "failed", errorMsg: String(err), updatedAt: new Date() },
      });
    }
  })();

  return NextResponse.json(task);
}
