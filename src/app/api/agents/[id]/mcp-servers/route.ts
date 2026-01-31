import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;

  const agent = await prisma.agent.findUnique({ where: { id } });
  if (!agent) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }

  const mcpServers = await prisma.agentMcpServer.findMany({
    where: { agentId: id },
    include: { mcpServer: true },
  });

  return NextResponse.json(mcpServers);
}

export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();

  const agent = await prisma.agent.findUnique({ where: { id } });
  if (!agent) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }

  // Expect body.mcpServers: Array<{ mcpServerId: string; isEnabled: boolean }>
  const mcpServers: Array<{ mcpServerId: string; isEnabled: boolean }> =
    body.mcpServers;

  if (!Array.isArray(mcpServers)) {
    return NextResponse.json(
      { error: "mcpServers must be an array" },
      { status: 400 }
    );
  }

  // Validate all referenced MCP servers exist
  const serverIds = mcpServers.map((s) => s.mcpServerId);
  const existingServers = await prisma.mcpServer.findMany({
    where: { id: { in: serverIds } },
  });
  if (existingServers.length !== serverIds.length) {
    return NextResponse.json(
      { error: "One or more MCP servers not found" },
      { status: 400 }
    );
  }

  // Replace all links in a transaction
  await prisma.$transaction([
    prisma.agentMcpServer.deleteMany({ where: { agentId: id } }),
    prisma.agentMcpServer.createMany({
      data: mcpServers.map((s) => ({
        agentId: id,
        mcpServerId: s.mcpServerId,
        isEnabled: s.isEnabled ?? true,
      })),
    }),
  ]);

  const updated = await prisma.agentMcpServer.findMany({
    where: { agentId: id },
    include: { mcpServer: true },
  });

  return NextResponse.json(updated);
}
