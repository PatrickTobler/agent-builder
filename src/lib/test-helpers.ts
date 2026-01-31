import { PrismaClient } from "@prisma/client";

const testPrisma = new PrismaClient({
  datasourceUrl: "file:./test.db",
});

export { testPrisma };

export async function cleanDatabase() {
  await testPrisma.executionLog.deleteMany();
  await testPrisma.agentSkill.deleteMany();
  await testPrisma.agentMcpServer.deleteMany();
  await testPrisma.agent.deleteMany();
  await testPrisma.mcpServer.deleteMany();
  await testPrisma.skill.deleteMany();
}

export async function seedAgent(overrides: Partial<{
  name: string;
  email: string;
  description: string;
  systemPrompt: string;
  isActive: boolean;
}> = {}) {
  return testPrisma.agent.create({
    data: {
      name: overrides.name ?? "Test Agent",
      email: overrides.email ?? `test-${Date.now()}@utxoag.com`,
      description: overrides.description ?? "A test agent",
      systemPrompt: overrides.systemPrompt ?? "You are a test agent.",
      isActive: overrides.isActive ?? true,
    },
  });
}

export async function seedMcpServer(overrides: Partial<{
  name: string;
  type: string;
  command: string;
  url: string;
  description: string;
}> = {}) {
  return testPrisma.mcpServer.create({
    data: {
      name: overrides.name ?? `test-server-${Date.now()}`,
      type: overrides.type ?? "stdio",
      command: overrides.command ?? "echo",
      description: overrides.description ?? "A test MCP server",
      url: overrides.url,
    },
  });
}

export async function seedSkill(overrides: Partial<{
  name: string;
  description: string;
  content: string;
}> = {}) {
  return testPrisma.skill.create({
    data: {
      name: overrides.name ?? `test-skill-${Date.now()}`,
      description: overrides.description ?? "A test skill",
      content: overrides.content ?? "Test skill content",
    },
  });
}
