import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;

  const server = await prisma.mcpServer.findUnique({
    where: { id },
    include: {
      agents: { include: { agent: true } },
    },
  });

  if (!server) {
    return NextResponse.json({ error: "MCP server not found" }, { status: 404 });
  }

  return NextResponse.json(server);
}

export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();

  const existing = await prisma.mcpServer.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "MCP server not found" }, { status: 404 });
  }

  if (body.name && body.name !== existing.name) {
    const nameTaken = await prisma.mcpServer.findUnique({
      where: { name: body.name },
    });
    if (nameTaken) {
      return NextResponse.json(
        { error: "An MCP server with this name already exists" },
        { status: 409 }
      );
    }
  }

  const server = await prisma.mcpServer.update({
    where: { id },
    data: {
      name: body.name ?? existing.name,
      type: body.type ?? existing.type,
      command: body.command !== undefined ? body.command : existing.command,
      args: body.args !== undefined ? body.args : existing.args,
      url: body.url !== undefined ? body.url : existing.url,
      headers: body.headers !== undefined ? body.headers : existing.headers,
      envVars: body.envVars !== undefined ? body.envVars : existing.envVars,
      description: body.description !== undefined ? body.description : existing.description,
    },
  });

  return NextResponse.json(server);
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;

  const existing = await prisma.mcpServer.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "MCP server not found" }, { status: 404 });
  }

  await prisma.mcpServer.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
