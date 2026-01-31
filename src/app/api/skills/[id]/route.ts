import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;

  const skill = await prisma.skill.findUnique({
    where: { id },
    include: {
      agents: { include: { agent: true } },
    },
  });

  if (!skill) {
    return NextResponse.json({ error: "Skill not found" }, { status: 404 });
  }

  return NextResponse.json(skill);
}

export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();

  const existing = await prisma.skill.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Skill not found" }, { status: 404 });
  }

  if (body.name && body.name !== existing.name) {
    const nameTaken = await prisma.skill.findUnique({
      where: { name: body.name },
    });
    if (nameTaken) {
      return NextResponse.json(
        { error: "A skill with this name already exists" },
        { status: 409 }
      );
    }
  }

  const skill = await prisma.skill.update({
    where: { id },
    data: {
      name: body.name ?? existing.name,
      content: body.content !== undefined ? body.content : existing.content,
      description: body.description !== undefined ? body.description : existing.description,
    },
  });

  return NextResponse.json(skill);
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { id } = await params;

  const existing = await prisma.skill.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Skill not found" }, { status: 404 });
  }

  await prisma.skill.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
