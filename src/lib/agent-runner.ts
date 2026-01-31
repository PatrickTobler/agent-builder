import { spawn } from "child_process";
import path from "path";

export interface AgentRunConfig {
  systemPrompt: string;
  skills: string[];
  mcpServers: McpServerConfig[];
  input: string;
  agentId: string;
  executionId: string;
}

export interface McpServerConfig {
  name: string;
  type: string;
  command?: string | null;
  args?: string | null;
  url?: string | null;
  headers?: string | null;
  envVars?: string | null;
}

export type AgentEvent =
  | { type: "start"; executionId: string }
  | { type: "text"; content: string }
  | { type: "done"; content: string; tokensUsed: number }
  | { type: "error"; message: string };

export function runAgent(config: AgentRunConfig): ReadableStream<AgentEvent> {
  const runnerPath = path.resolve(process.cwd(), "agent-runner", "run.py");

  return new ReadableStream<AgentEvent>({
    start(controller) {
      const proc = spawn("python3", [runnerPath], {
        stdio: ["pipe", "pipe", "pipe"],
        env: { ...process.env },
      });

      let buffer = "";

      proc.stdout.on("data", (chunk: Buffer) => {
        buffer += chunk.toString();
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const event = JSON.parse(line) as AgentEvent;
            controller.enqueue(event);
          } catch {
            // Skip non-JSON lines
          }
        }
      });

      let stderr = "";
      proc.stderr.on("data", (chunk: Buffer) => {
        stderr += chunk.toString();
      });

      proc.on("close", (code) => {
        // Flush remaining buffer
        if (buffer.trim()) {
          try {
            const event = JSON.parse(buffer) as AgentEvent;
            controller.enqueue(event);
          } catch {
            // Skip
          }
        }

        if (code !== 0 && code !== null) {
          controller.enqueue({
            type: "error",
            message: stderr || `Process exited with code ${code}`,
          });
        }
        controller.close();
      });

      proc.on("error", (err) => {
        controller.enqueue({
          type: "error",
          message: `Failed to spawn agent runner: ${err.message}`,
        });
        controller.close();
      });

      // Write config to stdin
      proc.stdin.write(JSON.stringify(config));
      proc.stdin.end();
    },
  });
}

export async function collectEvents(
  stream: ReadableStream<AgentEvent>
): Promise<AgentEvent[]> {
  const events: AgentEvent[] = [];
  const reader = stream.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    events.push(value);
  }
  return events;
}
