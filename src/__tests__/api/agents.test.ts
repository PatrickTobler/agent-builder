// @vitest-environment node
import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { testPrisma, cleanDatabase, seedAgent } from "@/lib/test-helpers";

// We test the Prisma operations directly since Next.js route handlers
// require the Next.js runtime. This validates the core business logic.

describe("Agents CRUD", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await testPrisma.$disconnect();
  });

  describe("Create agent", () => {
    it("creates an agent with required fields", async () => {
      const agent = await testPrisma.agent.create({
        data: {
          name: "Test Agent",
          email: "test@utxoag.com",
          systemPrompt: "You are helpful.",
        },
      });

      expect(agent.id).toBeDefined();
      expect(agent.name).toBe("Test Agent");
      expect(agent.email).toBe("test@utxoag.com");
      expect(agent.isActive).toBe(true);
    });

    it("rejects duplicate email", async () => {
      await seedAgent({ email: "dup@utxoag.com" });

      await expect(
        testPrisma.agent.create({
          data: { name: "Dup", email: "dup@utxoag.com" },
        })
      ).rejects.toThrow();
    });

    it("sets defaults correctly", async () => {
      const agent = await testPrisma.agent.create({
        data: { name: "Defaults", email: "defaults@utxoag.com" },
      });

      expect(agent.isActive).toBe(true);
      expect(agent.systemPrompt).toBe("");
      expect(agent.description).toBeNull();
    });
  });

  describe("Read agents", () => {
    it("returns all agents", async () => {
      await seedAgent({ name: "Agent 1", email: "a1@utxoag.com" });
      await seedAgent({ name: "Agent 2", email: "a2@utxoag.com" });

      const agents = await testPrisma.agent.findMany();
      expect(agents).toHaveLength(2);
    });

    it("includes relations", async () => {
      const agent = await seedAgent({ email: "rel@utxoag.com" });
      const server = await testPrisma.mcpServer.create({
        data: { name: "test-server", type: "stdio", command: "echo" },
      });
      await testPrisma.agentMcpServer.create({
        data: { agentId: agent.id, mcpServerId: server.id },
      });

      const found = await testPrisma.agent.findUnique({
        where: { id: agent.id },
        include: {
          mcpServers: { include: { mcpServer: true } },
          skills: { include: { skill: true } },
        },
      });

      expect(found!.mcpServers).toHaveLength(1);
      expect(found!.mcpServers[0].mcpServer.name).toBe("test-server");
    });

    it("returns single agent by id", async () => {
      const agent = await seedAgent({ name: "Single", email: "single@utxoag.com" });

      const found = await testPrisma.agent.findUnique({
        where: { id: agent.id },
      });

      expect(found).not.toBeNull();
      expect(found!.name).toBe("Single");
    });

    it("returns null for non-existent id", async () => {
      const found = await testPrisma.agent.findUnique({
        where: { id: "nonexistent" },
      });
      expect(found).toBeNull();
    });
  });

  describe("Update agent", () => {
    it("updates fields", async () => {
      const agent = await seedAgent({ email: "upd@utxoag.com" });

      const updated = await testPrisma.agent.update({
        where: { id: agent.id },
        data: { name: "Updated Name", isActive: false },
      });

      expect(updated.name).toBe("Updated Name");
      expect(updated.isActive).toBe(false);
    });

    it("rejects email update to existing email", async () => {
      await seedAgent({ email: "taken@utxoag.com" });
      const agent = await seedAgent({ email: "mine@utxoag.com" });

      await expect(
        testPrisma.agent.update({
          where: { id: agent.id },
          data: { email: "taken@utxoag.com" },
        })
      ).rejects.toThrow();
    });
  });

  describe("Delete agent", () => {
    it("deletes an agent", async () => {
      const agent = await seedAgent({ email: "del@utxoag.com" });

      await testPrisma.agent.delete({ where: { id: agent.id } });

      const found = await testPrisma.agent.findUnique({
        where: { id: agent.id },
      });
      expect(found).toBeNull();
    });

    it("cascades to relations", async () => {
      const agent = await seedAgent({ email: "cascade@utxoag.com" });
      const server = await testPrisma.mcpServer.create({
        data: { name: "cascade-server", type: "stdio", command: "echo" },
      });
      await testPrisma.agentMcpServer.create({
        data: { agentId: agent.id, mcpServerId: server.id },
      });

      await testPrisma.agent.delete({ where: { id: agent.id } });

      const links = await testPrisma.agentMcpServer.findMany({
        where: { agentId: agent.id },
      });
      expect(links).toHaveLength(0);
    });
  });
});
