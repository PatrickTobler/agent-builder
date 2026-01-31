"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";

type McpServer = {
  id: string;
  name: string;
  type: string;
  command: string | null;
  args: string | null;
  url: string | null;
  description: string | null;
  agents: { agent: { id: string; name: string } }[];
};

export default function McpServersPage() {
  const [servers, setServers] = useState<McpServer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", type: "stdio", command: "", args: "", url: "", description: "" });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  function fetchServers() {
    fetch("/api/mcp-servers")
      .then((r) => r.json())
      .then(setServers)
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => { fetchServers(); }, []);

  function resetForm() {
    setForm({ name: "", type: "stdio", command: "", args: "", url: "", description: "" });
    setShowForm(false);
    setEditingId(null);
    setError(null);
  }

  function startEdit(s: McpServer) {
    setForm({
      name: s.name,
      type: s.type,
      command: s.command ?? "",
      args: s.args ?? "",
      url: s.url ?? "",
      description: s.description ?? "",
    });
    setEditingId(s.id);
    setShowForm(true);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const payload = {
      name: form.name,
      type: form.type,
      command: form.type === "stdio" ? form.command : null,
      args: form.type === "stdio" ? form.args || null : null,
      url: form.type === "http" ? form.url : null,
      description: form.description || null,
    };

    try {
      const res = editingId
        ? await fetch(`/api/mcp-servers/${editingId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
        : await fetch("/api/mcp-servers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });

      if (!res.ok) {
        const d = await res.json();
        setError(d.error || "Failed to save");
        return;
      }
      toast(editingId ? "Server updated" : "Server created");
      resetForm();
      fetchServers();
    } catch {
      setError("Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this MCP server?")) return;
    await fetch(`/api/mcp-servers/${id}`, { method: "DELETE" });
    toast("Server deleted");
    fetchServers();
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-zinc-800" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 animate-pulse rounded-lg bg-zinc-800/50" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">MCP Servers</h1>
          <p className="mt-1 text-sm text-zinc-400">Manage global MCP server configurations.</p>
        </div>
        {!showForm && (
          <button
            onClick={() => { resetForm(); setShowForm(true); }}
            className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-600"
          >
            Add Server
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
          <h3 className="text-sm font-medium text-white">{editingId ? "Edit Server" : "New Server"}</h3>
          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-zinc-400">Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Type</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-blue-500">
                <option value="stdio">stdio</option>
                <option value="http">http</option>
              </select>
            </div>
          </div>

          {form.type === "stdio" ? (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-zinc-400">Command</label>
                <input value={form.command} onChange={(e) => setForm({ ...form, command: e.target.value })} required className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono text-sm text-white outline-none focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400">Args</label>
                <input value={form.args} onChange={(e) => setForm({ ...form, args: e.target.value })} className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono text-sm text-white outline-none focus:border-blue-500" />
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs text-zinc-400">URL</label>
              <input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} required className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono text-sm text-white outline-none focus:border-blue-500" />
            </div>
          )}

          <div>
            <label className="block text-xs text-zinc-400">Description</label>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-blue-500" />
          </div>

          <div className="flex items-center gap-3">
            <button type="submit" disabled={saving} className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 disabled:opacity-50">
              {saving ? "Saving..." : editingId ? "Update" : "Create"}
            </button>
            <button type="button" onClick={resetForm} className="text-sm text-zinc-500 hover:text-zinc-300">Cancel</button>
          </div>
        </form>
      )}

      {servers.length === 0 && !showForm ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 py-16">
          <p className="text-sm text-zinc-500">No MCP servers yet</p>
          <button onClick={() => setShowForm(true)} className="mt-3 text-sm font-medium text-blue-500 hover:text-blue-400">
            Add your first server
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {servers.map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/50 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-white">{s.name}</span>
                  <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-xs text-zinc-400">{s.type}</span>
                  <span className="text-xs text-zinc-600">Used by {s.agents.length} agent{s.agents.length !== 1 ? "s" : ""}</span>
                </div>
                {s.description && <p className="mt-0.5 truncate text-xs text-zinc-500">{s.description}</p>}
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => startEdit(s)} className="text-xs text-zinc-500 hover:text-white">Edit</button>
                <button onClick={() => handleDelete(s.id)} className="text-xs text-red-400/60 hover:text-red-400">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
