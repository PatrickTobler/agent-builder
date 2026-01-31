// @vitest-environment node
import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { testPrisma, cleanDatabase, seedSkill, seedAgent } from "@/lib/test-helpers";

describe("Skills CRUD", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await testPrisma.$disconnect();
  });

  describe("Create skill", () => {
    it("creates a skill with required fields", async () => {
      const skill = await testPrisma.skill.create({
        data: {
          name: "code-review",
          content: "You are an expert code reviewer. Review code for bugs and best practices.",
          description: "Code review skill",
        },
      });

      expect(skill.id).toBeDefined();
      expect(skill.name).toBe("code-review");
      expect(skill.content).toContain("code reviewer");
    });

    it("rejects duplicate name", async () => {
      await seedSkill({ name: "dup-skill" });

      await expect(
        testPrisma.skill.create({
          data: { name: "dup-skill", content: "duplicate" },
        })
      ).rejects.toThrow();
    });

    it("requires content field", async () => {
      await expect(
        testPrisma.skill.create({
          data: { name: "no-content" } as never,
        })
      ).rejects.toThrow();
    });

    it("allows null description", async () => {
      const skill = await testPrisma.skill.create({
        data: { name: "no-desc", content: "some content" },
      });

      expect(skill.description).toBeNull();
    });
  });

  describe("Read skills", () => {
    it("returns all skills", async () => {
      await seedSkill({ name: "skill-1" });
      await seedSkill({ name: "skill-2" });

      const skills = await testPrisma.skill.findMany();
      expect(skills).toHaveLength(2);
    });

    it("returns single skill by id", async () => {
      const skill = await seedSkill({ name: "single-skill" });

      const found = await testPrisma.skill.findUnique({
        where: { id: skill.id },
      });

      expect(found).not.toBeNull();
      expect(found!.name).toBe("single-skill");
    });

    it("returns null for non-existent id", async () => {
      const found = await testPrisma.skill.findUnique({
        where: { id: "nonexistent" },
      });
      expect(found).toBeNull();
    });

    it("includes agent relations", async () => {
      const skill = await seedSkill({ name: "rel-skill" });
      const agent = await seedAgent({ email: "rel@utxoag.com" });
      await testPrisma.agentSkill.create({
        data: { agentId: agent.id, skillId: skill.id },
      });

      const found = await testPrisma.skill.findUnique({
        where: { id: skill.id },
        include: { agents: { include: { agent: true } } },
      });

      expect(found!.agents).toHaveLength(1);
      expect(found!.agents[0].agent.email).toBe("rel@utxoag.com");
    });
  });

  describe("Update skill", () => {
    it("updates fields", async () => {
      const skill = await seedSkill({ name: "upd-skill" });

      const updated = await testPrisma.skill.update({
        where: { id: skill.id },
        data: { content: "Updated content", description: "Updated desc" },
      });

      expect(updated.content).toBe("Updated content");
      expect(updated.description).toBe("Updated desc");
    });

    it("rejects name update to existing name", async () => {
      await seedSkill({ name: "taken-skill" });
      const skill = await seedSkill({ name: "my-skill" });

      await expect(
        testPrisma.skill.update({
          where: { id: skill.id },
          data: { name: "taken-skill" },
        })
      ).rejects.toThrow();
    });
  });

  describe("Delete skill", () => {
    it("deletes a skill", async () => {
      const skill = await seedSkill({ name: "del-skill" });

      await testPrisma.skill.delete({ where: { id: skill.id } });

      const found = await testPrisma.skill.findUnique({
        where: { id: skill.id },
      });
      expect(found).toBeNull();
    });

    it("cascades to agent links", async () => {
      const skill = await seedSkill({ name: "cascade-skill" });
      const agent = await seedAgent({ email: "cascade@utxoag.com" });
      await testPrisma.agentSkill.create({
        data: { agentId: agent.id, skillId: skill.id },
      });

      await testPrisma.skill.delete({ where: { id: skill.id } });

      const links = await testPrisma.agentSkill.findMany({
        where: { skillId: skill.id },
      });
      expect(links).toHaveLength(0);
    });
  });
});
