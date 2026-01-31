// @vitest-environment node
import { describe, it, expect, beforeEach, afterAll, vi } from "vitest";
import {
  testPrisma,
  cleanDatabase,
  seedAgent,
  seedMcpServer,
  seedSkill,
} from "@/lib/test-helpers";

describe("Agent Run & Logs", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await testPrisma.$disconnect();
  });

  describe("ExecutionLog creation", () => {
    it("creates an execution log for an agent run", async () => {
      const agent = await seedAgent({ email: "run1@utxoag.com" });

      const log = await testPrisma.executionLog.create({
        data: {
          agentId: agent.id,
          trigger: "manual",
          inputBody: "Hello, agent!",
          status: "running",
        },
      });

      expect(log.id).toBeDefined();
      expect(log.agentId).toBe(agent.id);
      expect(log.trigger).toBe("manual");
      expect(log.inputBody).toBe("Hello, agent!");
      expect(log.status).toBe("running");
      expect(log.startedAt).toBeInstanceOf(Date);
    });

    it("updates execution log on completion", async () => {
      const agent = await seedAgent({ email: "run2@utxoag.com" });

      const log = await testPrisma.executionLog.create({
        data: {
          agentId: agent.id,
          trigger: "manual",
          inputBody: "Test input",
          status: "running",
        },
      });

      const updated = await testPrisma.executionLog.update({
        where: { id: log.id },
        data: {
          status: "completed",
          outputText: "Agent response here",
          tokensUsed: 150,
          durationMs: 2500,
          completedAt: new Date(),
        },
      });

      expect(updated.status).toBe("completed");
      expect(updated.outputText).toBe("Agent response here");
      expect(updated.tokensUsed).toBe(150);
      expect(updated.durationMs).toBe(2500);
      expect(updated.completedAt).toBeInstanceOf(Date);
    });

    it("updates execution log on failure", async () => {
      const agent = await seedAgent({ email: "run3@utxoag.com" });

      const log = await testPrisma.executionLog.create({
        data: {
          agentId: agent.id,
          trigger: "manual",
          inputBody: "Failing input",
          status: "running",
        },
      });

      const updated = await testPrisma.executionLog.update({
        where: { id: log.id },
        data: {
          status: "failed",
          errorMessage: "Process exited with code 1",
          durationMs: 500,
          completedAt: new Date(),
        },
      });

      expect(updated.status).toBe("failed");
      expect(updated.errorMessage).toBe("Process exited with code 1");
    });

    it("rejects execution log for non-existent agent", async () => {
      await expect(
        testPrisma.executionLog.create({
          data: {
            agentId: "nonexistent",
            trigger: "manual",
            status: "running",
          },
        })
      ).rejects.toThrow();
    });
  });

  describe("Agent run config assembly", () => {
    it("assembles correct config with enabled skills and MCP servers", async () => {
      const agent = await seedAgent({
        email: "assembly1@utxoag.com",
        systemPrompt: "You are a helpful agent.",
      });
      const server1 = await seedMcpServer({ name: "run-server-1", type: "stdio", command: "npx mcp-tool" });
      const server2 = await seedMcpServer({ name: "run-server-2", type: "http", url: "https://api.example.com" });
      const skill1 = await seedSkill({ name: "run-skill-1", content: "Skill 1 instructions" });
      const skill2 = await seedSkill({ name: "run-skill-2", content: "Skill 2 instructions" });

      await testPrisma.agentMcpServer.createMany({
        data: [
          { agentId: agent.id, mcpServerId: server1.id, isEnabled: true },
          { agentId: agent.id, mcpServerId: server2.id, isEnabled: false },
        ],
      });
      await testPrisma.agentSkill.createMany({
        data: [
          { agentId: agent.id, skillId: skill1.id, isEnabled: true },
          { agentId: agent.id, skillId: skill2.id, isEnabled: false },
        ],
      });

      const fullAgent = await testPrisma.agent.findUnique({
        where: { id: agent.id },
        include: {
          mcpServers: { include: { mcpServer: true } },
          skills: { include: { skill: true } },
        },
      });

      const enabledServers = fullAgent!.mcpServers
        .filter((s) => s.isEnabled)
        .map((s) => s.mcpServer);
      const enabledSkills = fullAgent!.skills
        .filter((s) => s.isEnabled)
        .map((s) => s.skill.content);

      expect(enabledServers).toHaveLength(1);
      expect(enabledServers[0].name).toBe("run-server-1");
      expect(enabledSkills).toHaveLength(1);
      expect(enabledSkills[0]).toBe("Skill 1 instructions");
    });

    it("inactive agent should not be runnable", async () => {
      const agent = await seedAgent({
        email: "inactive1@utxoag.com",
        isActive: false,
      });

      expect(agent.isActive).toBe(false);
    });
  });

  describe("Agent logs retrieval", () => {
    it("returns logs sorted by startedAt descending", async () => {
      const agent = await seedAgent({ email: "logs1@utxoag.com" });

      const log1 = await testPrisma.executionLog.create({
        data: {
          agentId: agent.id,
          trigger: "manual",
          status: "completed",
          startedAt: new Date("2025-01-01T10:00:00Z"),
        },
      });
      const log2 = await testPrisma.executionLog.create({
        data: {
          agentId: agent.id,
          trigger: "email",
          status: "completed",
          startedAt: new Date("2025-01-02T10:00:00Z"),
        },
      });
      const log3 = await testPrisma.executionLog.create({
        data: {
          agentId: agent.id,
          trigger: "manual",
          status: "failed",
          startedAt: new Date("2025-01-03T10:00:00Z"),
        },
      });

      const logs = await testPrisma.executionLog.findMany({
        where: { agentId: agent.id },
        orderBy: { startedAt: "desc" },
      });

      expect(logs).toHaveLength(3);
      expect(logs[0].id).toBe(log3.id);
      expect(logs[1].id).toBe(log2.id);
      expect(logs[2].id).toBe(log1.id);
    });

    it("filters logs by status", async () => {
      const agent = await seedAgent({ email: "logs2@utxoag.com" });

      await testPrisma.executionLog.createMany({
        data: [
          { agentId: agent.id, trigger: "manual", status: "completed" },
          { agentId: agent.id, trigger: "manual", status: "failed" },
          { agentId: agent.id, trigger: "email", status: "completed" },
        ],
      });

      const failed = await testPrisma.executionLog.findMany({
        where: { agentId: agent.id, status: "failed" },
      });
      expect(failed).toHaveLength(1);

      const completed = await testPrisma.executionLog.findMany({
        where: { agentId: agent.id, status: "completed" },
      });
      expect(completed).toHaveLength(2);
    });

    it("filters logs by trigger type", async () => {
      const agent = await seedAgent({ email: "logs3@utxoag.com" });

      await testPrisma.executionLog.createMany({
        data: [
          { agentId: agent.id, trigger: "manual", status: "completed" },
          { agentId: agent.id, trigger: "email", status: "completed" },
          { agentId: agent.id, trigger: "email", status: "failed" },
        ],
      });

      const emailLogs = await testPrisma.executionLog.findMany({
        where: { agentId: agent.id, trigger: "email" },
      });
      expect(emailLogs).toHaveLength(2);
    });

    it("global logs across all agents", async () => {
      const agent1 = await seedAgent({ email: "global1@utxoag.com" });
      const agent2 = await seedAgent({ email: "global2@utxoag.com" });

      await testPrisma.executionLog.createMany({
        data: [
          { agentId: agent1.id, trigger: "manual", status: "completed" },
          { agentId: agent2.id, trigger: "email", status: "failed" },
          { agentId: agent1.id, trigger: "email", status: "completed" },
        ],
      });

      const allLogs = await testPrisma.executionLog.findMany({
        orderBy: { startedAt: "desc" },
        include: { agent: { select: { name: true, email: true } } },
      });

      expect(allLogs).toHaveLength(3);
      expect(allLogs[0].agent).toBeDefined();
      expect(allLogs[0].agent.name).toBeDefined();
    });

    it("cascades delete logs when agent is deleted", async () => {
      const agent = await seedAgent({ email: "cascade1@utxoag.com" });

      await testPrisma.executionLog.createMany({
        data: [
          { agentId: agent.id, trigger: "manual", status: "completed" },
          { agentId: agent.id, trigger: "manual", status: "failed" },
        ],
      });

      await testPrisma.agent.delete({ where: { id: agent.id } });

      const logs = await testPrisma.executionLog.findMany({
        where: { agentId: agent.id },
      });
      expect(logs).toHaveLength(0);
    });
  });
});
