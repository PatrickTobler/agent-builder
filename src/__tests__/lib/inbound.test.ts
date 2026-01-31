// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockClient = {
  emails: {
    send: vi.fn().mockResolvedValue({ id: "email_1", message_id: "msg_1" }),
    reply: vi.fn().mockResolvedValue({
      id: "reply_1",
      message_id: "msg_reply_1",
      replied_to_email_id: "email_1",
      is_thread_reply: true,
    }),
  },
  emailAddresses: {
    create: vi.fn().mockResolvedValue({
      id: "addr_1",
      address: "test@utxoag.com",
      domainId: "dom_1",
      isActive: true,
    }),
    delete: vi.fn().mockResolvedValue({
      message: "Email address deleted",
      cleanup: { emailAddress: "test@utxoag.com" },
    }),
    list: vi.fn().mockResolvedValue({
      data: [],
      pagination: { hasMore: false, limit: 50, offset: 0, total: 0 },
    }),
  },
  endpoints: {
    list: vi.fn().mockResolvedValue({
      data: [{ id: "ep_1", name: "Agent Builder", type: "webhook" }],
      pagination: { hasMore: false, limit: 50, offset: 0, total: 1 },
    }),
  },
};

vi.mock("inboundemail", () => {
  // Must return a constructor-compatible function
  function MockInbound() {
    return mockClient;
  }
  MockInbound.prototype = {};

  return {
    default: MockInbound,
    verifyWebhookFromHeaders: vi.fn().mockResolvedValue(true),
  };
});

describe("Inbound Client", () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.INBOUND_API_KEY = "test-api-key";
    process.env.INBOUND_DOMAIN_ID = "dom_test";
    process.env.INBOUND_ENDPOINT_ID = "ep_test";
  });

  it("creates a singleton client with API key", async () => {
    const { inbound } = await import("@/lib/inbound");
    expect(inbound).toBeDefined();
    expect(inbound.emails).toBeDefined();
    expect(inbound.emailAddresses).toBeDefined();
  });

  it("sends reply to an email with correct threading", async () => {
    const { sendReply } = await import("@/lib/inbound");

    const result = await sendReply({
      emailId: "email_abc",
      from: "agent@utxoag.com",
      text: "Here is my response.",
    });

    expect(result).toBeDefined();
    expect(result.id).toBe("reply_1");

    const { inbound } = await import("@/lib/inbound");
    expect(inbound.emails.reply).toHaveBeenCalledWith("email_abc", {
      from: "agent@utxoag.com",
      text: "Here is my response.",
    });
  });

  it("creates an email address on Inbound.new", async () => {
    const { createEmailAddress } = await import("@/lib/inbound");

    const result = await createEmailAddress("newagent@utxoag.com");

    expect(result).toBeDefined();
    expect(result.id).toBe("addr_1");

    const { inbound } = await import("@/lib/inbound");
    expect(inbound.emailAddresses.create).toHaveBeenCalledWith({
      address: "newagent@utxoag.com",
      domainId: "dom_test",
      endpointId: "ep_test",
    });
  });

  it("deletes an email address on Inbound.new", async () => {
    const { deleteEmailAddress } = await import("@/lib/inbound");

    // Mock list to return the address we want to delete
    const { inbound } = await import("@/lib/inbound");
    vi.mocked(inbound.emailAddresses.list).mockResolvedValueOnce({
      data: [
        {
          id: "addr_to_delete",
          address: "oldagent@utxoag.com",
          domainId: "dom_1",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          userId: "user_1",
          isActive: true,
          isReceiptRuleConfigured: false,
          receiptRuleName: null,
          endpointId: null,
          webhookId: null,
        },
      ] as never,
      pagination: { hasMore: false, limit: 50, offset: 0, total: 1 },
    });

    await deleteEmailAddress("oldagent@utxoag.com");

    expect(inbound.emailAddresses.delete).toHaveBeenCalledWith("addr_to_delete");
  });

  it("verifyWebhook delegates to SDK verifyWebhookFromHeaders", async () => {
    const { verifyWebhook } = await import("@/lib/inbound");
    const { verifyWebhookFromHeaders } = await import("inboundemail");

    const mockHeaders = new Headers({
      "x-webhook-verification-token": "token",
    });

    const result = await verifyWebhook(mockHeaders);
    expect(result).toBe(true);
    expect(verifyWebhookFromHeaders).toHaveBeenCalled();
  });
});
