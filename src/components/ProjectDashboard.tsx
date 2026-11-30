"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { formatDate } from "@/lib/dates";

export type ProjectSummary = {
  id: string;
  name: string;
  description: string;
  status?: string;
  sowCount: number;
  clientName?: string | null;
  updatedAt: string;
};

type ClientOption = { id: string; name: string };

export function ProjectDashboard({ projects: initial }: { projects: ProjectSummary[] }) {
  const router = useRouter();
  const [projects] = useState(initial);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [clientId, setClientId] = useState("");
  const [newClientName, setNewClientName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/clients")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setClients(data.map((c: ClientOption) => ({ id: c.id, name: c.name })));
      })
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.clientName || "").toLowerCase().includes(q)
    );
  }, [projects, query]);

  const totalSows = projects.reduce((sum, p) => sum + p.sowCount, 0);

  async function createProject(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      let resolvedClientId = clientId || null;
      if (newClientName.trim()) {
        const cRes = await fetch("/api/clients", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: newClientName.trim() }),
        });
        const cData = await cRes.json();
        if (!cRes.ok) {
          setError(cData.error || "Could not create client");
          return;
        }
        resolvedClientId = cData.id;
      }

      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          clientId: resolvedClientId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create project");
        return;
      }
      setOpen(false);
      setName("");
      setDescription("");
      setClientId("");
      setNewClientName("");
      router.push(`/projects/${data.id}`);
      router.refresh();
    } catch {
      setError("Unable to create project");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      title="Projects"
      subtitle="Organize SOW documents by project. Open a folder to add, rename, and update statements of work."
      actions={
        <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
          + New project
        </button>
      }
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-8 animate-fade-up stagger-1">
        <div className="rounded-xl border border-line bg-paper-raised px-4 py-3">
          <p className="text-xs uppercase tracking-wider text-muted">Projects</p>
          <p className="font-display text-2xl mt-1">{projects.length}</p>
        </div>
        <div className="rounded-xl border border-line bg-paper-raised px-4 py-3">
          <p className="text-xs uppercase tracking-wider text-muted">Total SOWs</p>
          <p className="font-display text-2xl mt-1">{totalSows}</p>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-xl border border-line bg-paper-raised px-4 py-3 flex items-center">
          <input
            className="field border-0 bg-transparent px-0 shadow-none focus:shadow-none"
            placeholder="Search projects…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-paper-raised/50 px-6 py-16 text-center animate-fade-up">
          <p className="font-display text-xl text-ink">No projects yet</p>
          <p className="text-muted mt-2 text-sm">
            Create a project folder to start storing SOW documents.
          </p>
          <button type="button" className="btn btn-primary mt-6" onClick={() => setOpen(true)}>
            Create first project
          </button>
        </div>
      ) : (
        <ul className="grid sm:grid-cols-2 gap-4">
          {filtered.map((project, i) => (
            <li
              key={project.id}
              className={`animate-fade-up stagger-${Math.min((i % 4) + 1, 4)}`}
            >
              <Link
                href={`/projects/${project.id}`}
                className="group block h-full rounded-[20px] border border-line bg-paper-raised p-5 transition hover:border-crimson/30 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-display text-xl text-ink group-hover:text-accent transition-colors truncate">
                      {project.name}
                    </h2>
                    {project.description ? (
                      <p className="mt-2 text-sm text-muted line-clamp-2 leading-relaxed">
                        {project.description}
                      </p>
                    ) : (
                      <p className="mt-2 text-sm text-muted/70 italic">No description</p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-lg bg-ink text-paper px-2.5 py-1 text-sm font-medium">
                    {project.sowCount} SOW{project.sowCount === 1 ? "" : "s"}
                  </span>
                </div>
                <p className="mt-4 text-xs text-muted">
                  {project.clientName ? `${project.clientName} · ` : ""}
                  Updated {formatDate(project.updatedAt)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Modal open={open} title="New project" onClose={() => setOpen(false)}>
        <form onSubmit={createProject} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Project name</span>
            <input
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Acme Platform Rebuild"
              required
              autoFocus
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Description</span>
            <textarea
              className="field min-h-[88px] resize-y"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional context for this project folder"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Client</span>
            <select
              className="field"
              value={clientId}
              onChange={(e) => {
                setClientId(e.target.value);
                if (e.target.value) setNewClientName("");
              }}
            >
              <option value="">No client</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Or create new client</span>
            <input
              className="field"
              value={newClientName}
              onChange={(e) => {
                setNewClientName(e.target.value);
                if (e.target.value) setClientId("");
              }}
              placeholder="Client company name"
            />
          </label>
          {error && <p className="text-sm text-danger">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Creating…" : "Create project"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
