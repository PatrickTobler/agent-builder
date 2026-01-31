import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params;

  const agent = await prisma.agent.findUnique({ where: { id } });
  if (!agent) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }

  const skills = await prisma.agentSkill.findMany({
    where: { agentId: id },
    include: { skill: true },
  });

  return NextResponse.json(skills);
}

export async function PUT(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await request.json();

  const agent = await prisma.agent.findUnique({ where: { id } });
  if (!agent) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }

  // Expect body.skills: Array<{ skillId: string; isEnabled: boolean }>
  const skills: Array<{ skillId: string; isEnabled: boolean }> = body.skills;

  if (!Array.isArray(skills)) {
    return NextResponse.json(
      { error: "skills must be an array" },
      { status: 400 }
    );
  }

  // Validate all referenced skills exist
  const skillIds = skills.map((s) => s.skillId);
  const existingSkills = await prisma.skill.findMany({
    where: { id: { in: skillIds } },
  });
  if (existingSkills.length !== skillIds.length) {
    return NextResponse.json(
      { error: "One or more skills not found" },
      { status: 400 }
    );
  }

  // Replace all links in a transaction
  await prisma.$transaction([
    prisma.agentSkill.deleteMany({ where: { agentId: id } }),
    prisma.agentSkill.createMany({
      data: skills.map((s) => ({
        agentId: id,
        skillId: s.skillId,
        isEnabled: s.isEnabled ?? true,
      })),
    }),
  ]);

  const updated = await prisma.agentSkill.findMany({
    where: { agentId: id },
    include: { skill: true },
  });

  return NextResponse.json(updated);
}
