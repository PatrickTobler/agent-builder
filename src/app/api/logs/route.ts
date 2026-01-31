import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const agentId = url.searchParams.get("agentId");
  const status = url.searchParams.get("status");
  const trigger = url.searchParams.get("trigger");
  const limit = parseInt(url.searchParams.get("limit") ?? "50", 10);
  const offset = parseInt(url.searchParams.get("offset") ?? "0", 10);

  const where: Record<string, unknown> = {};
  if (agentId) where.agentId = agentId;
  if (status) where.status = status;
  if (trigger) where.trigger = trigger;

  const [logs, total] = await Promise.all([
    prisma.executionLog.findMany({
      where,
      orderBy: { startedAt: "desc" },
      take: limit,
      skip: offset,
      include: {
        agent: { select: { name: true, email: true } },
      },
    }),
    prisma.executionLog.count({ where }),
  ]);

  return NextResponse.json({ logs, total });
}
