// @vitest-environment node
import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { testPrisma, cleanDatabase, seedMcpServer } from "@/lib/test-helpers";

describe("MCP Servers CRUD", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await testPrisma.$disconnect();
  });

  describe("Create MCP server", () => {
    it("creates a stdio server with required fields", async () => {
      const server = await testPrisma.mcpServer.create({
        data: {
          name: "github-server",
          type: "stdio",
          command: "npx -y @modelcontextprotocol/server-github",
          description: "GitHub MCP server",
        },
      });

      expect(server.id).toBeDefined();
      expect(server.name).toBe("github-server");
      expect(server.type).toBe("stdio");
      expect(server.command).toBe("npx -y @modelcontextprotocol/server-github");
    });

    it("creates an http server with url", async () => {
      const server = await testPrisma.mcpServer.create({
        data: {
          name: "http-server",
          type: "http",
          url: "https://api.example.com/mcp",
          headers: JSON.stringify({ Authorization: "Bearer token" }),
        },
      });

      expect(server.type).toBe("http");
      expect(server.url).toBe("https://api.example.com/mcp");
      expect(server.headers).toContain("Bearer");
    });

    it("rejects duplicate name", async () => {
      await seedMcpServer({ name: "dup-server" });

      await expect(
        testPrisma.mcpServer.create({
          data: { name: "dup-server", command: "echo" },
        })
      ).rejects.toThrow();
    });

    it("sets defaults correctly", async () => {
      const server = await testPrisma.mcpServer.create({
        data: { name: "defaults-server", command: "echo" },
      });

      expect(server.type).toBe("stdio");
      expect(server.url).toBeNull();
      expect(server.headers).toBeNull();
      expect(server.description).toBeNull();
    });

    it("stores args and envVars as strings", async () => {
      const server = await testPrisma.mcpServer.create({
        data: {
          name: "args-server",
          command: "node",
          args: JSON.stringify(["server.js", "--port", "3000"]),
          envVars: JSON.stringify({ API_KEY: "secret" }),
        },
      });

      expect(JSON.parse(server.args!)).toEqual(["server.js", "--port", "3000"]);
      expect(JSON.parse(server.envVars!)).toEqual({ API_KEY: "secret" });
    });
  });

  describe("Read MCP servers", () => {
    it("returns all servers", async () => {
      await seedMcpServer({ name: "server-1" });
      await seedMcpServer({ name: "server-2" });

      const servers = await testPrisma.mcpServer.findMany();
      expect(servers).toHaveLength(2);
    });

    it("returns single server by id", async () => {
      const server = await seedMcpServer({ name: "single-server" });

      const found = await testPrisma.mcpServer.findUnique({
        where: { id: server.id },
      });

      expect(found).not.toBeNull();
      expect(found!.name).toBe("single-server");
    });

    it("returns null for non-existent id", async () => {
      const found = await testPrisma.mcpServer.findUnique({
        where: { id: "nonexistent" },
      });
      expect(found).toBeNull();
    });

    it("includes agent relations", async () => {
      const server = await seedMcpServer({ name: "rel-server" });
      const agent = await testPrisma.agent.create({
        data: { name: "Agent", email: "rel@utxoag.com" },
      });
      await testPrisma.agentMcpServer.create({
        data: { agentId: agent.id, mcpServerId: server.id },
      });

      const found = await testPrisma.mcpServer.findUnique({
        where: { id: server.id },
        include: { agents: { include: { agent: true } } },
      });

      expect(found!.agents).toHaveLength(1);
      expect(found!.agents[0].agent.name).toBe("Agent");
    });
  });

  describe("Update MCP server", () => {
    it("updates fields", async () => {
      const server = await seedMcpServer({ name: "upd-server" });

      const updated = await testPrisma.mcpServer.update({
        where: { id: server.id },
        data: { description: "Updated description", command: "new-cmd" },
      });

      expect(updated.description).toBe("Updated description");
      expect(updated.command).toBe("new-cmd");
    });

    it("rejects name update to existing name", async () => {
      await seedMcpServer({ name: "taken-name" });
      const server = await seedMcpServer({ name: "my-server" });

      await expect(
        testPrisma.mcpServer.update({
          where: { id: server.id },
          data: { name: "taken-name" },
        })
      ).rejects.toThrow();
    });
  });

  describe("Delete MCP server", () => {
    it("deletes a server", async () => {
      const server = await seedMcpServer({ name: "del-server" });

      await testPrisma.mcpServer.delete({ where: { id: server.id } });

      const found = await testPrisma.mcpServer.findUnique({
        where: { id: server.id },
      });
      expect(found).toBeNull();
    });

    it("cascades to agent links", async () => {
      const server = await seedMcpServer({ name: "cascade-server" });
      const agent = await testPrisma.agent.create({
        data: { name: "Agent", email: "cascade@utxoag.com" },
      });
      await testPrisma.agentMcpServer.create({
        data: { agentId: agent.id, mcpServerId: server.id },
      });

      await testPrisma.mcpServer.delete({ where: { id: server.id } });

      const links = await testPrisma.agentMcpServer.findMany({
        where: { mcpServerId: server.id },
      });
      expect(links).toHaveLength(0);
    });
  });
});
