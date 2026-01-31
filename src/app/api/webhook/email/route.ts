import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyWebhook, sendReply } from "@/lib/inbound";
import { runAgent, type McpServerConfig } from "@/lib/agent-runner";

interface WebhookPayload {
  event: string;
  email: {
    id: string;
    recipient: string;
    subject: string;
    from: { text: string; addresses: Array<{ address: string; name: string | null }> };
    cleanedContent: {
      text: string | null;
      html: string | null;
    };
  };
}

export async function POST(request: Request) {
  // Verify webhook signature
  const isValid = await verifyWebhook(request.headers as unknown as Headers);
  if (!isValid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: WebhookPayload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!payload.event || payload.event !== "email.received") {
    return NextResponse.json({ error: "Invalid event type" }, { status: 400 });
  }

  if (!payload.email?.recipient) {
    return NextResponse.json({ error: "Missing email data" }, { status: 400 });
  }

  const recipientEmail = payload.email.recipient;
  const senderEmail = payload.email.from?.addresses?.[0]?.address ?? payload.email.from?.text ?? "";
  const subject = payload.email.subject ?? "";
  const body = payload.email.cleanedContent?.text ?? payload.email.cleanedContent?.html ?? "";

  // Find agent by email
  const agent = await prisma.agent.findUnique({
    where: { email: recipientEmail },
    include: {
      mcpServers: { include: { mcpServer: true } },
      skills: { include: { skill: true } },
    },
  });

  if (!agent) {
    return NextResponse.json(
      { error: "No agent found for this email address" },
      { status: 404 }
    );
  }

  if (!agent.isActive) {
    return NextResponse.json(
      { error: "Agent is inactive" },
      { status: 404 }
    );
  }

  // Create execution log
  const executionLog = await prisma.executionLog.create({
    data: {
      agentId: agent.id,
      trigger: "email",
      inputEmail: senderEmail,
      inputSubject: subject,
      inputBody: body,
      status: "running",
    },
  });

  const startTime = Date.now();

  // Build agent config
  const enabledServers: McpServerConfig[] = agent.mcpServers
    .filter((s) => s.isEnabled)
    .map((s) => ({
      name: s.mcpServer.name,
      type: s.mcpServer.type,
      command: s.mcpServer.command,
      args: s.mcpServer.args,
      url: s.mcpServer.url,
      headers: s.mcpServer.headers,
      envVars: s.mcpServer.envVars,
    }));

  const enabledSkills = agent.skills
    .filter((s) => s.isEnabled)
    .map((s) => s.skill.content);

  const input = `From: ${senderEmail}\nSubject: ${subject}\n\n${body}`;

  // Run agent
  const agentStream = runAgent({
    systemPrompt: agent.systemPrompt,
    skills: enabledSkills,
    mcpServers: enabledServers,
    input,
    agentId: agent.id,
    executionId: executionLog.id,
  });

  // Collect agent output
  const reader = agentStream.getReader();
  let fullOutput = "";
  let tokensUsed = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      if (value.type === "text") {
        fullOutput += value.content;
      } else if (value.type === "done") {
        fullOutput = value.content;
        tokensUsed = value.tokensUsed;
      } else if (value.type === "error") {
        await prisma.executionLog.update({
          where: { id: executionLog.id },
          data: {
            status: "failed",
            errorMessage: value.message,
            durationMs: Date.now() - startTime,
            completedAt: new Date(),
          },
        });
        return NextResponse.json(
          { error: "Agent execution failed", executionLogId: executionLog.id },
          { status: 500 }
        );
      }
    }

    // Send reply email
    try {
      await sendReply({
        emailId: payload.email.id,
        from: agent.email,
        text: fullOutput,
      });
    } catch (replyErr) {
      console.error("Failed to send reply email:", replyErr);
    }

    // Update execution log
    await prisma.executionLog.update({
      where: { id: executionLog.id },
      data: {
        status: "completed",
        outputText: fullOutput,
        tokensUsed,
        durationMs: Date.now() - startTime,
        completedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      executionLogId: executionLog.id,
    });
  } catch (err) {
    await prisma.executionLog.update({
      where: { id: executionLog.id },
      data: {
        status: "failed",
        errorMessage: err instanceof Error ? err.message : "Unknown error",
        durationMs: Date.now() - startTime,
        completedAt: new Date(),
      },
    });

    return NextResponse.json(
      { error: "Internal error", executionLogId: executionLog.id },
      { status: 500 }
    );
  }
}
