// @vitest-environment node
import { describe, it, expect, beforeEach, afterAll, vi } from "vitest";
import {
  testPrisma,
  cleanDatabase,
  seedAgent,
  seedMcpServer,
  seedSkill,
} from "@/lib/test-helpers";

// Mock prisma to use test database
vi.mock("@/lib/prisma", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PrismaClient } = require("@prisma/client");
  return { prisma: new PrismaClient({ datasourceUrl: "file:./test.db" }) };
});

// Mock the inbound client before importing route
vi.mock("@/lib/inbound", () => ({
  inbound: {
    emails: {
      reply: vi.fn().mockResolvedValue({ id: "reply_123", message_id: "msg_123" }),
    },
  },
  verifyWebhook: vi.fn().mockResolvedValue(true),
  sendReply: vi.fn().mockResolvedValue({ id: "reply_123", message_id: "msg_123" }),
}));

// Mock the agent-runner to avoid spawning Python
vi.mock("@/lib/agent-runner", () => ({
  runAgent: vi.fn().mockImplementation(() =>
    new ReadableStream({
      start(controller) {
        controller.enqueue({ type: "start", executionId: "test" });
        controller.enqueue({ type: "text", content: "Agent reply" });
        controller.enqueue({ type: "done", content: "Agent reply", tokensUsed: 50 });
        controller.close();
      },
    })
  ),
}));

import { POST } from "@/app/api/webhook/email/route";
import { verifyWebhook } from "@/lib/inbound";

function makeWebhookPayload(overrides: Record<string, unknown> = {}) {
  return {
    event: "email.received",
    timestamp: new Date().toISOString(),
    email: {
      id: "email_abc123",
      messageId: "<msg-001@mail.example.com>",
      from: {
        text: "sender@example.com",
        addresses: [{ address: "sender@example.com", name: "Sender" }],
      },
      to: {
        text: "agent@utxoag.com",
        addresses: [{ address: "agent@utxoag.com", name: null }],
      },
      recipient: "agent@utxoag.com",
      subject: "Hello Agent",
      receivedAt: new Date().toISOString(),
      parsedData: {
        messageId: "<msg-001@mail.example.com>",
        date: new Date().toISOString(),
        subject: "Hello Agent",
        from: {
          text: "sender@example.com",
          addresses: [{ address: "sender@example.com", name: "Sender" }],
        },
        to: {
          text: "agent@utxoag.com",
          addresses: [{ address: "agent@utxoag.com", name: null }],
        },
        cc: null,
        bcc: null,
        replyTo: null,
        inReplyTo: undefined,
        references: undefined,
        textBody: "Hello, can you help me?",
        htmlBody: null,
        raw: "",
        attachments: [],
        headers: {},
        priority: undefined,
      },
      cleanedContent: {
        html: null,
        text: "Hello, can you help me?",
        hasHtml: false,
        hasText: true,
        attachments: [],
        headers: {},
      },
    },
    endpoint: {
      id: "ep_123",
      name: "Agent Builder Webhook",
      type: "webhook",
    },
    ...overrides,
  };
}

function makeRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost:3000/api/webhook/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-webhook-verification-token": "test-token",
      "x-endpoint-id": "ep_123",
      "x-webhook-event": "email.received",
      "x-webhook-timestamp": new Date().toISOString(),
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

describe("Webhook Email Route", () => {
  beforeEach(async () => {
    await cleanDatabase();
    vi.clearAllMocks();
  });

  afterAll(async () => {
    await cleanDatabase();
    await testPrisma.$disconnect();
  });

  it("processes valid webhook payload and creates execution log", async () => {
    const agent = await seedAgent({ email: "agent@utxoag.com" });
    const payload = makeWebhookPayload();
    const request = makeRequest(payload);

    const response = await POST(request);
    expect(response.status).toBe(200);

    const json = await response.json();
    expect(json.success).toBe(true);
    expect(json.executionLogId).toBeDefined();

    // Verify execution log was created
    const log = await testPrisma.executionLog.findUnique({
      where: { id: json.executionLogId },
    });
    expect(log).not.toBeNull();
    expect(log!.trigger).toBe("email");
    expect(log!.inputEmail).toBe("sender@example.com");
    expect(log!.inputSubject).toBe("Hello Agent");
    expect(log!.inputBody).toBe("Hello, can you help me?");
    expect(log!.agentId).toBe(agent.id);
  });

  it("returns 400 for invalid payload (missing event)", async () => {
    const payload = makeWebhookPayload();
    delete (payload as Record<string, unknown>).event;
    const request = makeRequest(payload);

    const response = await POST(request);
    expect(response.status).toBe(400);

    const json = await response.json();
    expect(json.error).toBeDefined();
  });

  it("returns 400 for invalid payload (missing email)", async () => {
    const request = makeRequest({ event: "email.received" });

    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it("returns 404 for unknown recipient email", async () => {
    await seedAgent({ email: "other-agent@utxoag.com" });
    const payload = makeWebhookPayload();
    const request = makeRequest(payload);

    const response = await POST(request);
    expect(response.status).toBe(404);

    const json = await response.json();
    expect(json.error).toContain("No agent found");
  });

  it("returns 404 for inactive agent", async () => {
    await seedAgent({ email: "agent@utxoag.com", isActive: false });
    const payload = makeWebhookPayload();
    const request = makeRequest(payload);

    const response = await POST(request);
    expect(response.status).toBe(404);

    const json = await response.json();
    expect(json.error).toContain("inactive");
  });

  it("returns 401 when webhook verification fails", async () => {
    vi.mocked(verifyWebhook).mockResolvedValueOnce(false);
    await seedAgent({ email: "agent@utxoag.com" });
    const payload = makeWebhookPayload();
    const request = makeRequest(payload);

    const response = await POST(request);
    expect(response.status).toBe(401);
  });

  it("creates execution log with email metadata", async () => {
    const agent = await seedAgent({ email: "agent@utxoag.com" });
    const payload = makeWebhookPayload();
    const request = makeRequest(payload);

    const response = await POST(request);
    const json = await response.json();

    const log = await testPrisma.executionLog.findUnique({
      where: { id: json.executionLogId },
    });
    expect(log!.trigger).toBe("email");
    expect(log!.inputEmail).toBe("sender@example.com");
    expect(log!.inputSubject).toBe("Hello Agent");
    expect(log!.inputBody).toBe("Hello, can you help me?");
  });

  it("uses cleaned text content as input body", async () => {
    await seedAgent({ email: "agent@utxoag.com" });
    const payload = makeWebhookPayload();
    // Override with HTML-only content
    payload.email.cleanedContent.text = null;
    payload.email.cleanedContent.html = "<p>HTML email body</p>";
    payload.email.cleanedContent.hasText = false;
    payload.email.cleanedContent.hasHtml = true;
    payload.email.parsedData.textBody = null;
    payload.email.parsedData.htmlBody = "<p>HTML email body</p>";

    const request = makeRequest(payload);
    const response = await POST(request);
    const json = await response.json();

    const log = await testPrisma.executionLog.findUnique({
      where: { id: json.executionLogId },
    });
    // Falls back to HTML when no text
    expect(log!.inputBody).toBe("<p>HTML email body</p>");
  });

  it("runs the agent with correct config from enabled servers and skills", async () => {
    const agent = await seedAgent({
      email: "agent@utxoag.com",
      systemPrompt: "You reply to emails.",
    });
    const server = await seedMcpServer({ name: "webhook-server-1", type: "stdio", command: "echo" });
    const skill = await seedSkill({ name: "webhook-skill-1", content: "Be polite." });

    await testPrisma.agentMcpServer.create({
      data: { agentId: agent.id, mcpServerId: server.id, isEnabled: true },
    });
    await testPrisma.agentSkill.create({
      data: { agentId: agent.id, skillId: skill.id, isEnabled: true },
    });

    const payload = makeWebhookPayload();
    const request = makeRequest(payload);

    const response = await POST(request);
    expect(response.status).toBe(200);

    const { runAgent } = await import("@/lib/agent-runner");
    expect(runAgent).toHaveBeenCalledWith(
      expect.objectContaining({
        systemPrompt: "You reply to emails.",
        skills: ["Be polite."],
        input: expect.stringContaining("Hello, can you help me?"),
        agentId: agent.id,
      })
    );
  });
});
