import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const servers = await prisma.mcpServer.findMany({
    include: {
      agents: { include: { agent: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(servers);
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  if (!body.name) {
    return NextResponse.json(
      { error: "name is required" },
      { status: 400 }
    );
  }

  if (body.type === "stdio" || (!body.type && !body.url)) {
    if (!body.command) {
      return NextResponse.json(
        { error: "command is required for stdio servers" },
        { status: 400 }
      );
    }
  }

  if (body.type === "http" && !body.url) {
    return NextResponse.json(
      { error: "url is required for http servers" },
      { status: 400 }
    );
  }

  const existing = await prisma.mcpServer.findUnique({
    where: { name: body.name },
  });

  if (existing) {
    return NextResponse.json(
      { error: "An MCP server with this name already exists" },
      { status: 409 }
    );
  }

  const server = await prisma.mcpServer.create({
    data: {
      name: body.name,
      type: body.type ?? "stdio",
      command: body.command ?? null,
      args: body.args ?? null,
      url: body.url ?? null,
      headers: body.headers ?? null,
      envVars: body.envVars ?? null,
      description: body.description ?? null,
    },
  });

  return NextResponse.json(server, { status: 201 });
}
