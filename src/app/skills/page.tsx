"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";

type Skill = {
  id: string;
  name: string;
  description: string | null;
  content: string;
  agents: { agent: { id: string; name: string } }[];
};

export default function SkillsPage() {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", description: "", content: "" });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  function fetchSkills() {
    fetch("/api/skills")
      .then((r) => r.json())
      .then(setSkills)
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => { fetchSkills(); }, []);

  function resetForm() {
    setForm({ name: "", description: "", content: "" });
    setShowForm(false);
    setEditingId(null);
    setError(null);
  }

  function startEdit(s: Skill) {
    setForm({ name: s.name, description: s.description ?? "", content: s.content });
    setEditingId(s.id);
    setShowForm(true);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = editingId
        ? await fetch(`/api/skills/${editingId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) })
        : await fetch("/api/skills", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });

      if (!res.ok) {
        const d = await res.json();
        setError(d.error || "Failed to save");
        return;
      }
      toast(editingId ? "Skill updated" : "Skill created");
      resetForm();
      fetchSkills();
    } catch {
      setError("Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this skill?")) return;
    await fetch(`/api/skills/${id}`, { method: "DELETE" });
    toast("Skill deleted");
    fetchSkills();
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
          <h1 className="text-2xl font-semibold text-white">Skills</h1>
          <p className="mt-1 text-sm text-zinc-400">Manage reusable skill prompts for agents.</p>
        </div>
        {!showForm && (
          <button
            onClick={() => { resetForm(); setShowForm(true); }}
            className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-600"
          >
            Add Skill
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
          <h3 className="text-sm font-medium text-white">{editingId ? "Edit Skill" : "New Skill"}</h3>
          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-zinc-400">Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Description</label>
              <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white outline-none focus:border-blue-500" />
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-400">Content</label>
            <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} required rows={6} className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono text-sm text-white outline-none focus:border-blue-500" />
          </div>

          <div className="flex items-center gap-3">
            <button type="submit" disabled={saving} className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 disabled:opacity-50">
              {saving ? "Saving..." : editingId ? "Update" : "Create"}
            </button>
            <button type="button" onClick={resetForm} className="text-sm text-zinc-500 hover:text-zinc-300">Cancel</button>
          </div>
        </form>
      )}

      {skills.length === 0 && !showForm ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-zinc-800 py-16">
          <p className="text-sm text-zinc-500">No skills yet</p>
          <button onClick={() => setShowForm(true)} className="mt-3 text-sm font-medium text-blue-500 hover:text-blue-400">
            Add your first skill
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {skills.map((s) => (
            <div key={s.id} className="rounded-lg border border-zinc-800 bg-zinc-900/50 px-4 py-3">
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white">{s.name}</span>
                    <span className="text-xs text-zinc-600">Used by {s.agents.length} agent{s.agents.length !== 1 ? "s" : ""}</span>
                  </div>
                  {s.description && <p className="mt-0.5 text-xs text-zinc-500">{s.description}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => startEdit(s)} className="text-xs text-zinc-500 hover:text-white">Edit</button>
                  <button onClick={() => handleDelete(s.id)} className="text-xs text-red-400/60 hover:text-red-400">Delete</button>
                </div>
              </div>
              <pre className="mt-2 max-h-24 overflow-hidden truncate rounded bg-zinc-900 p-2 font-mono text-xs text-zinc-400">
                {s.content}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
