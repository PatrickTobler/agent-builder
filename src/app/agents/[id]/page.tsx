"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/toast";

type McpServerRelation = {
  mcpServerId: string;
  isEnabled: boolean;
  mcpServer: { id: string; name: string; type: string };
};

type SkillRelation = {
  skillId: string;
  isEnabled: boolean;
  skill: { id: string; name: string };
};

type ExecutionLog = {
  id: string;
  trigger: string;
  status: string;
  durationMs: number | null;
  startedAt: string;
};

type Agent = {
  id: string;
  name: string;
  description: string | null;
  email: string;
  systemPrompt: string;
  isActive: boolean;
  mcpServers: McpServerRelation[];
  skills: SkillRelation[];
  executionLogs: ExecutionLog[];
};

export default function AgentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [agent, setAgent] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testInput, setTestInput] = useState("");
  const [testOutput, setTestOutput] = useState("");
  const [testing, setTesting] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const { toast } = useToast();

  const fetchAgent = useCallback(() => {
    fetch(`/api/agents/${id}`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(setAgent)
      .catch(() => setAgent(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    fetchAgent();
  }, [fetchAgent]);

  async function updateField(field: string, value: string | boolean) {
    if (!agent) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/agents/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
      });
      if (res.ok) {
        const updated = await res.json();
        setAgent((prev) => (prev ? { ...prev, ...updated } : prev));
        toast("Agent updated");
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleMcpServer(mcpServerId: string, isEnabled: boolean) {
    await fetch(`/api/agents/${id}/mcp-servers`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mcpServerId, isEnabled }),
    });
    fetchAgent();
  }

  async function toggleSkill(skillId: string, isEnabled: boolean) {
    await fetch(`/api/agents/${id}/skills`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skillId, isEnabled }),
    });
    fetchAgent();
  }

  async function runTest() {
    if (!testInput.trim()) return;
    setTesting(true);
    setTestOutput("");
    try {
      const res = await fetch(`/api/agents/${id}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: testInput }),
      });
      if (!res.ok || !res.body) {
        setTestOutput("Error: Failed to run agent");
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let output = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.text) {
                output += data.text;
                setTestOutput(output);
              }
            } catch {
              // skip non-JSON lines
            }
          }
        }
      }
    } catch {
      setTestOutput("Error: Failed to connect");
    } finally {
      setTesting(false);
    }
  }

  async function deleteAgent() {
    await fetch(`/api/agents/${id}`, { method: "DELETE" });
    toast("Agent deleted");
    router.push("/");
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-zinc-800" />
        <div className="h-64 animate-pulse rounded-lg bg-zinc-800/50" />
      </div>
    );
  }

  if (!agent) {
    return (
      <div className="space-y-4">
        <p className="text-zinc-400">Agent not found.</p>
        <Link href="/" className="text-sm text-blue-500 hover:text-blue-400">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* Header */}
      <div>
        <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-300">
          &larr; Dashboard
        </Link>
        <div className="mt-2 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-white">{agent.name}</h1>
            <p className="mt-0.5 text-sm text-zinc-500">{agent.email}</p>
          </div>
          <button
            onClick={() => updateField("isActive", !agent.isActive)}
            disabled={saving}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              agent.isActive
                ? "bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                : "bg-zinc-500/10 text-zinc-500 hover:bg-zinc-500/20"
            }`}
          >
            {agent.isActive ? "Active" : "Inactive"}
          </button>
        </div>
      </div>

      {/* System Prompt */}
      <Section title="System Prompt">
        <textarea
          defaultValue={agent.systemPrompt}
          onBlur={(e) => {
            if (e.target.value !== agent.systemPrompt) {
              updateField("systemPrompt", e.target.value);
            }
          }}
          rows={8}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono text-sm text-white placeholder-zinc-600 outline-none focus:border-blue-500"
          placeholder="You are a helpful assistant..."
        />
      </Section>

      {/* MCP Servers */}
      <Section title="MCP Servers">
        {agent.mcpServers.length === 0 ? (
          <p className="text-sm text-zinc-500">No MCP servers configured.</p>
        ) : (
          <div className="space-y-2">
            {agent.mcpServers.map((rel) => (
              <div
                key={rel.mcpServerId}
                className="flex items-center justify-between rounded-lg border border-zinc-800 px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm text-white">{rel.mcpServer.name}</span>
                  <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-xs text-zinc-400">
                    {rel.mcpServer.type}
                  </span>
                </div>
                <Toggle
                  enabled={rel.isEnabled}
                  onChange={(v) => toggleMcpServer(rel.mcpServerId, v)}
                />
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Skills */}
      <Section title="Skills">
        {agent.skills.length === 0 ? (
          <p className="text-sm text-zinc-500">No skills configured.</p>
        ) : (
          <div className="space-y-2">
            {agent.skills.map((rel) => (
              <div
                key={rel.skillId}
                className="flex items-center justify-between rounded-lg border border-zinc-800 px-3 py-2"
              >
                <span className="text-sm text-white">{rel.skill.name}</span>
                <Toggle
                  enabled={rel.isEnabled}
                  onChange={(v) => toggleSkill(rel.skillId, v)}
                />
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Test */}
      <Section title="Test">
        <div className="space-y-3">
          <textarea
            value={testInput}
            onChange={(e) => setTestInput(e.target.value)}
            rows={3}
            placeholder="Type a message to test the agent..."
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white placeholder-zinc-600 outline-none focus:border-blue-500"
          />
          <button
            onClick={runTest}
            disabled={testing || !testInput.trim()}
            className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-600 disabled:opacity-50"
          >
            {testing ? "Running..." : "Run"}
          </button>
          {testOutput && (
            <pre className="max-h-64 overflow-auto rounded-lg border border-zinc-800 bg-zinc-900 p-3 font-mono text-sm text-zinc-300">
              {testOutput}
            </pre>
          )}
        </div>
      </Section>

      {/* Recent Logs */}
      <Section title="Recent Logs">
        {agent.executionLogs.length === 0 ? (
          <p className="text-sm text-zinc-500">No execution logs yet.</p>
        ) : (
          <div className="space-y-1">
            {agent.executionLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between rounded-lg border border-zinc-800 px-3 py-2 text-sm"
              >
                <div className="flex items-center gap-3">
                  <StatusBadge status={log.status} />
                  <span className="text-zinc-400">{log.trigger}</span>
                </div>
                <div className="flex items-center gap-3">
                  {log.durationMs != null && (
                    <span className="text-xs text-zinc-500">
                      {(log.durationMs / 1000).toFixed(1)}s
                    </span>
                  )}
                  <span className="text-xs text-zinc-600">
                    {new Date(log.startedAt).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Danger Zone */}
      <Section title="Danger Zone">
        {showDelete ? (
          <div className="flex items-center gap-3">
            <p className="text-sm text-zinc-400">Delete this agent permanently?</p>
            <button
              onClick={deleteAgent}
              className="rounded-lg bg-red-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-600"
            >
              Confirm Delete
            </button>
            <button
              onClick={() => setShowDelete(false)}
              className="text-sm text-zinc-500 hover:text-zinc-300"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowDelete(true)}
            className="rounded-lg border border-red-500/20 px-3 py-1.5 text-sm text-red-400 transition-colors hover:bg-red-500/10"
          >
            Delete Agent
          </button>
        )}
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-medium text-zinc-300">{title}</h2>
      {children}
    </section>
  );
}

function Toggle({ enabled, onChange }: { enabled: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!enabled)}
      className={`relative h-5 w-9 rounded-full transition-colors ${
        enabled ? "bg-blue-500" : "bg-zinc-700"
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white transition-transform ${
          enabled ? "translate-x-4" : "translate-x-0"
        }`}
      />
    </button>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    completed: "bg-emerald-500/10 text-emerald-400",
    running: "bg-blue-500/10 text-blue-400",
    failed: "bg-red-500/10 text-red-400",
  };
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${colors[status] || "bg-zinc-500/10 text-zinc-500"}`}>
      {status}
    </span>
  );
}
