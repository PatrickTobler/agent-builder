import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runAgent, type AgentEvent, type McpServerConfig } from "@/lib/agent-runner";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;

  const agent = await prisma.agent.findUnique({
    where: { id },
    include: {
      mcpServers: { include: { mcpServer: true } },
      skills: { include: { skill: true } },
    },
  });

  if (!agent) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }

  if (!agent.isActive) {
    return NextResponse.json({ error: "Agent is inactive" }, { status: 400 });
  }

  let body: { input?: string } = {};
  try {
    body = await request.json();
  } catch {
    // Allow empty body, input defaults to empty string
  }

  const input = body.input ?? "";

  const executionLog = await prisma.executionLog.create({
    data: {
      agentId: agent.id,
      trigger: "manual",
      inputBody: input,
      status: "running",
    },
  });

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

  const startTime = Date.now();

  const agentStream = runAgent({
    systemPrompt: agent.systemPrompt,
    skills: enabledSkills,
    mcpServers: enabledServers,
    input,
    agentId: agent.id,
    executionId: executionLog.id,
  });

  const encoder = new TextEncoder();
  let fullOutput = "";
  let tokensUsed = 0;

  const sseStream = new ReadableStream({
    async start(controller) {
      const reader = agentStream.getReader();

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const event: AgentEvent = value;

          if (event.type === "text") {
            fullOutput += event.content;
          } else if (event.type === "done") {
            fullOutput = event.content;
            tokensUsed = event.tokensUsed;
          } else if (event.type === "error") {
            await prisma.executionLog.update({
              where: { id: executionLog.id },
              data: {
                status: "failed",
                errorMessage: event.message,
                durationMs: Date.now() - startTime,
                completedAt: new Date(),
              },
            });
          }

          const sseData = `data: ${JSON.stringify(event)}\n\n`;
          controller.enqueue(encoder.encode(sseData));
        }

        // Update log on successful completion if not already failed
        const currentLog = await prisma.executionLog.findUnique({
          where: { id: executionLog.id },
        });
        if (currentLog && currentLog.status === "running") {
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
        }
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
      } finally {
        controller.close();
      }
    },
  });

  return new Response(sseStream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "X-Execution-Id": executionLog.id,
    },
  });
}
