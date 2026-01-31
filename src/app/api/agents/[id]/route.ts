import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;

  const agent = await prisma.agent.findUnique({
    where: { id },
    include: {
      mcpServers: { include: { mcpServer: true } },
      skills: { include: { skill: true } },
      executionLogs: {
        orderBy: { startedAt: "desc" },
        take: 20,
      },
    },
  });

  if (!agent) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }

  return NextResponse.json(agent);
}

export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();

  const existing = await prisma.agent.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }

  if (body.email && body.email !== existing.email) {
    const emailTaken = await prisma.agent.findUnique({
      where: { email: body.email },
    });
    if (emailTaken) {
      return NextResponse.json(
        { error: "An agent with this email already exists" },
        { status: 409 }
      );
    }
  }

  const agent = await prisma.agent.update({
    where: { id },
    data: {
      name: body.name ?? existing.name,
      email: body.email ?? existing.email,
      description: body.description !== undefined ? body.description : existing.description,
      systemPrompt: body.systemPrompt !== undefined ? body.systemPrompt : existing.systemPrompt,
      isActive: body.isActive !== undefined ? body.isActive : existing.isActive,
    },
  });

  return NextResponse.json(agent);
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;

  const existing = await prisma.agent.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }

  await prisma.agent.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
