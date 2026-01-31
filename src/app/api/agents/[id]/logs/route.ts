import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const { id } = await params;

  const agent = await prisma.agent.findUnique({ where: { id } });
  if (!agent) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }

  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const trigger = url.searchParams.get("trigger");
  const limit = parseInt(url.searchParams.get("limit") ?? "50", 10);
  const offset = parseInt(url.searchParams.get("offset") ?? "0", 10);

  const where: Record<string, unknown> = { agentId: id };
  if (status) where.status = status;
  if (trigger) where.trigger = trigger;

  const [logs, total] = await Promise.all([
    prisma.executionLog.findMany({
      where,
      orderBy: { startedAt: "desc" },
      take: limit,
      skip: offset,
    }),
    prisma.executionLog.count({ where }),
  ]);

  return NextResponse.json({ logs, total });
}
