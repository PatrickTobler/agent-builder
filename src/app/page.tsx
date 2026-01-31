"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Agent = {
  id: string;
  name: string;
  description: string | null;
  email: string;
  isActive: boolean;
  createdAt: string;
  _count: { executionLogs: number };
};

export default function Dashboard() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/agents")
      .then((res) => res.json())
      .then((data) => setAgents(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const totalAgents = agents.length;
  const activeAgents = agents.filter((a) => a.isActive).length;
  const totalRuns = agents.reduce((sum, a) => sum + a._count.executionLogs, 0);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="h-7 w-32 animate-pulse rounded bg-zinc-800" />
            <div className="mt-2 h-4 w-64 animate-pulse rounded bg-zinc-800" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-lg bg-zinc-800/50" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-lg bg-zinc-800/50" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Dashboard</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Manage your AI agents, MCP servers, and skills.
          </p>
        </div>
        <Link
          href="/agents/new"
          className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-600"
        >
          New Agent
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Total Agents" value={totalAgents} />
        <StatCard label="Active" value={activeAgents} />
        <StatCard label="Total Runs" value={totalRuns} />
      </div>

      {agents.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 py-16">
          <p className="text-sm text-zinc-500">No agents yet</p>
          <Link
            href="/agents/new"
            className="mt-3 text-sm font-medium text-blue-500 hover:text-blue-400"
          >
            Create your first agent
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {agents.map((agent) => (
            <AgentCard key={agent.id} agent={agent} />
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 px-4 py-3">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-1 text-xl font-semibold text-white">{value}</p>
    </div>
  );
}

function AgentCard({ agent }: { agent: Agent }) {
  return (
    <Link
      href={`/agents/${agent.id}`}
      className="group rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 transition-colors hover:border-zinc-700 hover:bg-zinc-900"
    >
      <div className="flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-medium text-white group-hover:text-blue-400">
            {agent.name}
          </h3>
          <p className="mt-0.5 truncate text-xs text-zinc-500">{agent.email}</p>
        </div>
        <span
          className={`ml-2 inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium ${
            agent.isActive
              ? "bg-emerald-500/10 text-emerald-400"
              : "bg-zinc-500/10 text-zinc-500"
          }`}
        >
          {agent.isActive ? "Active" : "Inactive"}
        </span>
      </div>

      {agent.description && (
        <p className="mt-2 line-clamp-2 text-xs text-zinc-400">
          {agent.description}
        </p>
      )}

      <div className="mt-3 flex items-center gap-3 border-t border-zinc-800 pt-3">
        <span className="text-xs text-zinc-500">
          {agent._count.executionLogs} run{agent._count.executionLogs !== 1 ? "s" : ""}
        </span>
      </div>
    </Link>
  );
}
