"use client";

import { useEffect, useState } from "react";

type Log = {
  id: string;
  agentId: string;
  trigger: string;
  status: string;
  inputSubject: string | null;
  inputBody: string | null;
  outputText: string | null;
  errorMessage: string | null;
  durationMs: number | null;
  startedAt: string;
  completedAt: string | null;
  agent: { name: string; email: string };
};

export default function LogsPage() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [triggerFilter, setTriggerFilter] = useState("");

  function fetchLogs() {
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (triggerFilter) params.set("trigger", triggerFilter);
    params.set("limit", "50");

    fetch(`/api/logs?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setLogs(data.logs);
        setTotal(data.total);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => { fetchLogs(); }, [statusFilter, triggerFilter]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-zinc-800" />
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-12 animate-pulse rounded-lg bg-zinc-800/50" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Logs</h1>
        <p className="mt-1 text-sm text-zinc-400">{total} execution log{total !== 1 ? "s" : ""}</p>
      </div>

      <div className="flex items-center gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-sm text-white outline-none"
        >
          <option value="">All statuses</option>
          <option value="completed">Completed</option>
          <option value="running">Running</option>
          <option value="failed">Failed</option>
        </select>
        <select
          value={triggerFilter}
          onChange={(e) => setTriggerFilter(e.target.value)}
          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-sm text-white outline-none"
        >
          <option value="">All triggers</option>
          <option value="manual">Manual</option>
          <option value="email">Email</option>
        </select>
      </div>

      {logs.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 py-16">
          <p className="text-sm text-zinc-500">No logs yet</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/50">
                <th className="px-4 py-2.5 text-xs font-medium text-zinc-500">Agent</th>
                <th className="px-4 py-2.5 text-xs font-medium text-zinc-500">Status</th>
                <th className="px-4 py-2.5 text-xs font-medium text-zinc-500">Trigger</th>
                <th className="px-4 py-2.5 text-xs font-medium text-zinc-500">Duration</th>
                <th className="px-4 py-2.5 text-xs font-medium text-zinc-500">Time</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <>
                  <tr
                    key={log.id}
                    onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}
                    className="cursor-pointer border-b border-zinc-800/50 transition-colors hover:bg-zinc-900/50"
                  >
                    <td className="px-4 py-2.5 text-white">{log.agent.name}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={log.status} />
                    </td>
                    <td className="px-4 py-2.5 text-zinc-400">{log.trigger}</td>
                    <td className="px-4 py-2.5 text-zinc-500">
                      {log.durationMs != null ? `${(log.durationMs / 1000).toFixed(1)}s` : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-zinc-600">
                      {new Date(log.startedAt).toLocaleString()}
                    </td>
                  </tr>
                  {expandedId === log.id && (
                    <tr key={`${log.id}-detail`} className="border-b border-zinc-800/50">
                      <td colSpan={5} className="px-4 py-3">
                        <div className="space-y-2">
                          {log.inputSubject && (
                            <div>
                              <span className="text-xs text-zinc-500">Subject: </span>
                              <span className="text-xs text-zinc-300">{log.inputSubject}</span>
                            </div>
                          )}
                          {log.inputBody && (
                            <div>
                              <p className="text-xs text-zinc-500">Input:</p>
                              <pre className="mt-1 max-h-32 overflow-auto rounded bg-zinc-900 p-2 font-mono text-xs text-zinc-400">{log.inputBody}</pre>
                            </div>
                          )}
                          {log.outputText && (
                            <div>
                              <p className="text-xs text-zinc-500">Output:</p>
                              <pre className="mt-1 max-h-32 overflow-auto rounded bg-zinc-900 p-2 font-mono text-xs text-zinc-400">{log.outputText}</pre>
                            </div>
                          )}
                          {log.errorMessage && (
                            <div>
                              <p className="text-xs text-zinc-500">Error:</p>
                              <pre className="mt-1 rounded bg-red-500/10 p-2 font-mono text-xs text-red-400">{log.errorMessage}</pre>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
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
