// @vitest-environment node
import { describe, it, expect } from "vitest";
import { runAgent, collectEvents, type AgentRunConfig } from "@/lib/agent-runner";

// These tests run the actual Python process with controlled inputs.
// We don't set ANTHROPIC_API_KEY, so the Anthropic call will fail,
// but we can still verify the process lifecycle, JSON line parsing,
// and prompt/config assembly.

function makeConfig(overrides: Partial<AgentRunConfig> = {}): AgentRunConfig {
  return {
    systemPrompt: "You are a test agent.",
    skills: [],
    mcpServers: [],
    input: "Hello",
    agentId: "test-agent-id",
    executionId: "test-exec-id",
    ...overrides,
  };
}

describe("Agent Runner", () => {
  it("spawns Python process and receives start event", async () => {
    const config = makeConfig();
    const stream = runAgent(config);
    const events = await collectEvents(stream);

    expect(events.length).toBeGreaterThanOrEqual(1);
    const startEvent = events.find((e) => e.type === "start");
    expect(startEvent).toBeDefined();
    expect(startEvent!.type).toBe("start");
    if (startEvent!.type === "start") {
      expect(startEvent!.executionId).toBe("test-exec-id");
    }
  }, 15000);

  it("receives error event when API key is missing", async () => {
    const config = makeConfig();
    const stream = runAgent(config);
    const events = await collectEvents(stream);

    // Should have start + error (since no valid API key)
    const errorEvent = events.find((e) => e.type === "error");
    expect(errorEvent).toBeDefined();
  }, 15000);

  it("parses JSON line output correctly", async () => {
    const config = makeConfig({ executionId: "parse-test" });
    const stream = runAgent(config);
    const events = await collectEvents(stream);

    // Every event should be a valid AgentEvent
    for (const event of events) {
      expect(["start", "text", "done", "error"]).toContain(event.type);
    }
  }, 15000);

  it("passes skills in config", async () => {
    const config = makeConfig({
      skills: ["Skill A: do something", "Skill B: do another thing"],
      executionId: "skills-test",
    });
    const stream = runAgent(config);
    const events = await collectEvents(stream);

    // Process should still start successfully even with skills
    const startEvent = events.find((e) => e.type === "start");
    expect(startEvent).toBeDefined();
  }, 15000);

  it("passes MCP server config", async () => {
    const config = makeConfig({
      mcpServers: [
        {
          name: "test-server",
          type: "stdio",
          command: "echo",
          args: "hello world",
          url: null,
          headers: null,
          envVars: null,
        },
      ],
      executionId: "mcp-test",
    });
    const stream = runAgent(config);
    const events = await collectEvents(stream);

    const startEvent = events.find((e) => e.type === "start");
    expect(startEvent).toBeDefined();
  }, 15000);

  it("handles process errors gracefully", async () => {
    // Test with a completely broken config (no input field, but valid JSON)
    const config = makeConfig({ input: "" });
    const stream = runAgent(config);
    const events = await collectEvents(stream);

    // Should still get events (at least start)
    expect(events.length).toBeGreaterThanOrEqual(1);
  }, 15000);
});
