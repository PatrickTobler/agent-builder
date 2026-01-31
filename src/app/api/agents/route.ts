import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createEmailAddress } from "@/lib/inbound";

export async function GET() {
  const agents = await prisma.agent.findMany({
    include: {
      mcpServers: { include: { mcpServer: true } },
      skills: { include: { skill: true } },
      _count: { select: { executionLogs: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(agents);
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  if (!body.name || !body.email) {
    return NextResponse.json(
      { error: "name and email are required" },
      { status: 400 }
    );
  }

  const existing = await prisma.agent.findUnique({
    where: { email: body.email },
  });

  if (existing) {
    return NextResponse.json(
      { error: "An agent with this email already exists" },
      { status: 409 }
    );
  }

  const agent = await prisma.agent.create({
    data: {
      name: body.name,
      email: body.email,
      description: body.description ?? null,
      systemPrompt: body.systemPrompt ?? "",
      isActive: body.isActive ?? true,
    },
  });

  // Auto-create email address on Inbound.new (non-blocking)
  createEmailAddress(agent.email).catch((err) => {
    console.error("Failed to create Inbound.new email address:", err);
  });

  return NextResponse.json(agent, { status: 201 });
}
