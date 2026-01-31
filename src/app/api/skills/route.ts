import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const skills = await prisma.skill.findMany({
    include: {
      agents: { include: { agent: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(skills);
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  if (!body.name || !body.content) {
    return NextResponse.json(
      { error: "name and content are required" },
      { status: 400 }
    );
  }

  const existing = await prisma.skill.findUnique({
    where: { name: body.name },
  });

  if (existing) {
    return NextResponse.json(
      { error: "A skill with this name already exists" },
      { status: 409 }
    );
  }

  const skill = await prisma.skill.create({
    data: {
      name: body.name,
      content: body.content,
      description: body.description ?? null,
    },
  });

  return NextResponse.json(skill, { status: 201 });
}
