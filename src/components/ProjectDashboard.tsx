"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import {
  IconChevronRight,
  IconFolder,
  IconLayers,
  IconPlus,
  IconSearch,
} from "@/components/Icons";
import { Modal } from "@/components/Modal";
import { ButtonBusy } from "@/components/Spinner";
import { formatDate } from "@/lib/dates";
import { startRouteChange } from "@/lib/navigation";
import { notify } from "@/lib/toast";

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

export function ProjectDashboard({
  projects: initial,
  dbError,
}: {
  projects: ProjectSummary[];
  dbError?: string | null;
}) {
  const router = useRouter();
  const [projects] = useState(initial);
  const [clients, setClients] = useState<ClientOption[]>([]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [clientId, setClientId] = useState("");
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
    setSaving(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          clientId: clientId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify.error(data.error || "Could not create project");
        return;
      }
      setOpen(false);
      setName("");
      setDescription("");
      setClientId("");
      notify.success("Project created");
      startRouteChange();
      router.push(`/projects/${data.id}`);
      router.refresh();
    } catch {
      notify.error("Unable to create project");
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
          <IconPlus className="h-4 w-4" />
          New project
        </button>
      }
    >
      {dbError ? (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-crimson/30 bg-crimson-soft px-4 py-3 text-sm text-ink leading-relaxed animate-fade-up"
        >
          <p className="font-ui font-semibold text-crimson">Could not load projects</p>
          <p className="mt-1.5 text-ink-soft">{dbError}</p>
        </div>
      ) : null}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-8 animate-fade-up stagger-1">
        <div className="rounded-xl border border-line bg-paper-raised px-4 py-3">
          <p className="font-ui text-xs uppercase tracking-wider text-muted inline-flex items-center gap-1.5">
            <IconFolder className="h-3.5 w-3.5" />
            Projects
          </p>
          <p className="font-display text-2xl mt-1">{projects.length}</p>
        </div>
        <div className="rounded-xl border border-line bg-paper-raised px-4 py-3">
          <p className="font-ui text-xs uppercase tracking-wider text-muted inline-flex items-center gap-1.5">
            <IconLayers className="h-3.5 w-3.5" />
            Total SOWs
          </p>
          <p className="font-display text-2xl mt-1">{totalSows}</p>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-xl border border-line bg-paper-raised px-4 py-3 flex items-center gap-2">
          <IconSearch className="h-4 w-4 text-muted shrink-0" />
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
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-lg sm:text-xl text-ink group-hover:text-accent transition-colors break-words">
                      {project.name}
                    </h2>
                    <div className="mt-3 space-y-1">
                      {project.clientName ? (
                        <p className="font-ui text-sm font-semibold text-ink-soft">
                          Client · {project.clientName}
                        </p>
                      ) : (
                        <p className="font-ui text-sm text-muted/70">No client</p>
                      )}
                      {project.description ? (
                        <p className="text-sm text-muted line-clamp-2 leading-relaxed">
                          {project.description}
                        </p>
                      ) : (
                        <p className="text-sm text-muted/70 italic">No summary</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline-flex font-ui rounded-lg bg-ink text-paper px-2.5 py-1 text-sm font-medium">
                      {project.sowCount} SOW{project.sowCount === 1 ? "" : "s"}
                    </span>
                    <IconChevronRight className="h-4 w-4 text-muted group-hover:text-crimson transition-colors" />
                  </div>
                </div>
                <p className="sm:hidden mt-3 font-ui text-xs text-muted">
                  {project.sowCount} SOW{project.sowCount === 1 ? "" : "s"}
                </p>
                <p className="mt-4 text-xs text-muted font-ui">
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
              onChange={(e) => setClientId(e.target.value)}
            >
              <option value="">Select client…</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <div className="modal-actions pt-1">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <ButtonBusy label="Creating…" /> : "Create project"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
