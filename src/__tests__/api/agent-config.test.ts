// @vitest-environment node
import { describe, it, expect, beforeEach, afterAll } from "vitest";
import {
  testPrisma,
  cleanDatabase,
  seedAgent,
  seedMcpServer,
  seedSkill,
} from "@/lib/test-helpers";

describe("Agent Config Toggles", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await testPrisma.$disconnect();
  });

  describe("MCP Server toggles", () => {
    it("links an MCP server to an agent", async () => {
      const agent = await seedAgent({ email: "config1@utxoag.com" });
      const server = await seedMcpServer({ name: "config-server-1" });

      const link = await testPrisma.agentMcpServer.create({
        data: { agentId: agent.id, mcpServerId: server.id, isEnabled: true },
      });

      expect(link.agentId).toBe(agent.id);
      expect(link.mcpServerId).toBe(server.id);
      expect(link.isEnabled).toBe(true);
    });

    it("disables an MCP server for an agent", async () => {
      const agent = await seedAgent({ email: "config2@utxoag.com" });
      const server = await seedMcpServer({ name: "config-server-2" });

      await testPrisma.agentMcpServer.create({
        data: { agentId: agent.id, mcpServerId: server.id, isEnabled: true },
      });

      const updated = await testPrisma.agentMcpServer.update({
        where: {
          agentId_mcpServerId: {
            agentId: agent.id,
            mcpServerId: server.id,
          },
        },
        data: { isEnabled: false },
      });

      expect(updated.isEnabled).toBe(false);
    });

    it("re-enables a disabled MCP server", async () => {
      const agent = await seedAgent({ email: "config3@utxoag.com" });
      const server = await seedMcpServer({ name: "config-server-3" });

      await testPrisma.agentMcpServer.create({
        data: { agentId: agent.id, mcpServerId: server.id, isEnabled: false },
      });

      const updated = await testPrisma.agentMcpServer.update({
        where: {
          agentId_mcpServerId: {
            agentId: agent.id,
            mcpServerId: server.id,
          },
        },
        data: { isEnabled: true },
      });

      expect(updated.isEnabled).toBe(true);
    });

    it("removes an MCP server link from an agent", async () => {
      const agent = await seedAgent({ email: "config4@utxoag.com" });
      const server = await seedMcpServer({ name: "config-server-4" });

      await testPrisma.agentMcpServer.create({
        data: { agentId: agent.id, mcpServerId: server.id },
      });

      await testPrisma.agentMcpServer.delete({
        where: {
          agentId_mcpServerId: {
            agentId: agent.id,
            mcpServerId: server.id,
          },
        },
      });

      const links = await testPrisma.agentMcpServer.findMany({
        where: { agentId: agent.id },
      });
      expect(links).toHaveLength(0);
    });

    it("cannot link non-existent MCP server", async () => {
      const agent = await seedAgent({ email: "config5@utxoag.com" });

      await expect(
        testPrisma.agentMcpServer.create({
          data: { agentId: agent.id, mcpServerId: "nonexistent" },
        })
      ).rejects.toThrow();
    });

    it("cannot link to non-existent agent", async () => {
      const server = await seedMcpServer({ name: "config-server-5" });

      await expect(
        testPrisma.agentMcpServer.create({
          data: { agentId: "nonexistent", mcpServerId: server.id },
        })
      ).rejects.toThrow();
    });

    it("GET agent returns MCP servers with enabled state", async () => {
      const agent = await seedAgent({ email: "config6@utxoag.com" });
      const server1 = await seedMcpServer({ name: "enabled-server" });
      const server2 = await seedMcpServer({ name: "disabled-server" });

      await testPrisma.agentMcpServer.create({
        data: { agentId: agent.id, mcpServerId: server1.id, isEnabled: true },
      });
      await testPrisma.agentMcpServer.create({
        data: { agentId: agent.id, mcpServerId: server2.id, isEnabled: false },
      });

      const found = await testPrisma.agent.findUnique({
        where: { id: agent.id },
        include: { mcpServers: { include: { mcpServer: true } } },
      });

      expect(found!.mcpServers).toHaveLength(2);
      const enabled = found!.mcpServers.find(
        (s) => s.mcpServer.name === "enabled-server"
      );
      const disabled = found!.mcpServers.find(
        (s) => s.mcpServer.name === "disabled-server"
      );
      expect(enabled!.isEnabled).toBe(true);
      expect(disabled!.isEnabled).toBe(false);
    });
  });

  describe("Skill toggles", () => {
    it("links a skill to an agent", async () => {
      const agent = await seedAgent({ email: "skill1@utxoag.com" });
      const skill = await seedSkill({ name: "config-skill-1" });

      const link = await testPrisma.agentSkill.create({
        data: { agentId: agent.id, skillId: skill.id, isEnabled: true },
      });

      expect(link.agentId).toBe(agent.id);
      expect(link.skillId).toBe(skill.id);
      expect(link.isEnabled).toBe(true);
    });

    it("disables a skill for an agent", async () => {
      const agent = await seedAgent({ email: "skill2@utxoag.com" });
      const skill = await seedSkill({ name: "config-skill-2" });

      await testPrisma.agentSkill.create({
        data: { agentId: agent.id, skillId: skill.id, isEnabled: true },
      });

      const updated = await testPrisma.agentSkill.update({
        where: {
          agentId_skillId: { agentId: agent.id, skillId: skill.id },
        },
        data: { isEnabled: false },
      });

      expect(updated.isEnabled).toBe(false);
    });

    it("re-enables a disabled skill", async () => {
      const agent = await seedAgent({ email: "skill3@utxoag.com" });
      const skill = await seedSkill({ name: "config-skill-3" });

      await testPrisma.agentSkill.create({
        data: { agentId: agent.id, skillId: skill.id, isEnabled: false },
      });

      const updated = await testPrisma.agentSkill.update({
        where: {
          agentId_skillId: { agentId: agent.id, skillId: skill.id },
        },
        data: { isEnabled: true },
      });

      expect(updated.isEnabled).toBe(true);
    });

    it("removes a skill link from an agent", async () => {
      const agent = await seedAgent({ email: "skill4@utxoag.com" });
      const skill = await seedSkill({ name: "config-skill-4" });

      await testPrisma.agentSkill.create({
        data: { agentId: agent.id, skillId: skill.id },
      });

      await testPrisma.agentSkill.delete({
        where: {
          agentId_skillId: { agentId: agent.id, skillId: skill.id },
        },
      });

      const links = await testPrisma.agentSkill.findMany({
        where: { agentId: agent.id },
      });
      expect(links).toHaveLength(0);
    });

    it("cannot link non-existent skill", async () => {
      const agent = await seedAgent({ email: "skill5@utxoag.com" });

      await expect(
        testPrisma.agentSkill.create({
          data: { agentId: agent.id, skillId: "nonexistent" },
        })
      ).rejects.toThrow();
    });

    it("cannot link to non-existent agent", async () => {
      const skill = await seedSkill({ name: "config-skill-5" });

      await expect(
        testPrisma.agentSkill.create({
          data: { agentId: "nonexistent", skillId: skill.id },
        })
      ).rejects.toThrow();
    });

    it("GET agent returns skills with enabled state", async () => {
      const agent = await seedAgent({ email: "skill6@utxoag.com" });
      const skill1 = await seedSkill({ name: "enabled-skill" });
      const skill2 = await seedSkill({ name: "disabled-skill" });

      await testPrisma.agentSkill.create({
        data: { agentId: agent.id, skillId: skill1.id, isEnabled: true },
      });
      await testPrisma.agentSkill.create({
        data: { agentId: agent.id, skillId: skill2.id, isEnabled: false },
      });

      const found = await testPrisma.agent.findUnique({
        where: { id: agent.id },
        include: { skills: { include: { skill: true } } },
      });

      expect(found!.skills).toHaveLength(2);
      const enabled = found!.skills.find(
        (s) => s.skill.name === "enabled-skill"
      );
      const disabled = found!.skills.find(
        (s) => s.skill.name === "disabled-skill"
      );
      expect(enabled!.isEnabled).toBe(true);
      expect(disabled!.isEnabled).toBe(false);
    });
  });

  describe("Bulk config update", () => {
    it("sets multiple MCP servers at once via deleteMany + createMany", async () => {
      const agent = await seedAgent({ email: "bulk1@utxoag.com" });
      const server1 = await seedMcpServer({ name: "bulk-server-1" });
      const server2 = await seedMcpServer({ name: "bulk-server-2" });
      const server3 = await seedMcpServer({ name: "bulk-server-3" });

      // Initial: link server1 and server2
      await testPrisma.agentMcpServer.createMany({
        data: [
          { agentId: agent.id, mcpServerId: server1.id, isEnabled: true },
          { agentId: agent.id, mcpServerId: server2.id, isEnabled: true },
        ],
      });

      // Update: replace with server2 (disabled) and server3 (enabled)
      await testPrisma.agentMcpServer.deleteMany({
        where: { agentId: agent.id },
      });
      await testPrisma.agentMcpServer.createMany({
        data: [
          { agentId: agent.id, mcpServerId: server2.id, isEnabled: false },
          { agentId: agent.id, mcpServerId: server3.id, isEnabled: true },
        ],
      });

      const links = await testPrisma.agentMcpServer.findMany({
        where: { agentId: agent.id },
        include: { mcpServer: true },
      });

      expect(links).toHaveLength(2);
      const s2 = links.find((l) => l.mcpServer.name === "bulk-server-2");
      const s3 = links.find((l) => l.mcpServer.name === "bulk-server-3");
      expect(s2!.isEnabled).toBe(false);
      expect(s3!.isEnabled).toBe(true);
    });

    it("sets multiple skills at once via deleteMany + createMany", async () => {
      const agent = await seedAgent({ email: "bulk2@utxoag.com" });
      const skill1 = await seedSkill({ name: "bulk-skill-1" });
      const skill2 = await seedSkill({ name: "bulk-skill-2" });

      await testPrisma.agentSkill.createMany({
        data: [
          { agentId: agent.id, skillId: skill1.id, isEnabled: true },
        ],
      });

      // Update: replace with both skills, skill1 disabled
      await testPrisma.agentSkill.deleteMany({
        where: { agentId: agent.id },
      });
      await testPrisma.agentSkill.createMany({
        data: [
          { agentId: agent.id, skillId: skill1.id, isEnabled: false },
          { agentId: agent.id, skillId: skill2.id, isEnabled: true },
        ],
      });

      const links = await testPrisma.agentSkill.findMany({
        where: { agentId: agent.id },
        include: { skill: true },
      });

      expect(links).toHaveLength(2);
      const sk1 = links.find((l) => l.skill.name === "bulk-skill-1");
      const sk2 = links.find((l) => l.skill.name === "bulk-skill-2");
      expect(sk1!.isEnabled).toBe(false);
      expect(sk2!.isEnabled).toBe(true);
    });
  });
});
