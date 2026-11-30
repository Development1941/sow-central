"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { StatusBadge } from "@/components/StatusBadge";
import { PROJECT_STATUSES } from "@/lib/types";

type SowListItem = {
  id: string;
  name: string;
  status: string;
  version: string;
  updatedAt: string;
  documentCount: number;
};

type ProjectData = {
  id: string;
  name: string;
  description: string;
  status: string;
  clientId: string | null;
  clientName: string | null;
  tags: string[];
  sowCount: number;
  sows: SowListItem[];
};

type ClientOption = { id: string; name: string };

export function ProjectDetail({
  project: initial,
  clients,
}: {
  project: ProjectData;
  clients: ClientOption[];
}) {
  const router = useRouter();
  const [project, setProject] = useState(initial);
  const [renameOpen, setRenameOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  const [status, setStatus] = useState(initial.status);
  const [clientId, setClientId] = useState(initial.clientId || "");
  const [tagInput, setTagInput] = useState(initial.tags.join(", "));
  const [sowName, setSowName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function saveProject(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const tags = tagInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          status,
          clientId: clientId || null,
          tags,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update project");
        return;
      }
      setProject((p) => ({
        ...p,
        name: data.name,
        description: data.description,
        status: data.status,
        clientId: data.clientId,
        clientName: data.client?.name ?? null,
        tags: (data.tags || []).map((t: { name: string }) => t.name),
      }));
      setRenameOpen(false);
      router.refresh();
    } catch {
      setError("Unable to update project");
    } finally {
      setSaving(false);
    }
  }

  async function createSow(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/sows`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: sowName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create SOW");
        return;
      }
      setCreateOpen(false);
      setSowName("");
      router.push(`/projects/${project.id}/sows/${data.id}`);
      router.refresh();
    } catch {
      setError("Unable to create SOW");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProject() {
    if (
      !confirm(
        `Delete project "${project.name}" and all ${project.sowCount} SOW(s)? This cannot be undone.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/projects/${project.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <AppShell
      title={project.name}
      subtitle={
        [
          project.clientName,
          project.description ||
            `${project.sowCount} SOW${project.sowCount === 1 ? "" : "s"} in this project folder`,
        ]
          .filter(Boolean)
          .join(" · ")
      }
      actions={
        <>
          <button type="button" className="btn btn-secondary" onClick={() => setRenameOpen(true)}>
            Edit project
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
            + Add SOW
          </button>
        </>
      }
    >
      <div className="mb-6 flex flex-wrap items-center gap-3 animate-fade-up">
        <Link href="/" className="text-sm text-accent hover:underline">
          ← All projects
        </Link>
        <StatusBadge status={project.status} />
        {project.tags.map((tag) => (
          <span
            key={tag}
            className="rounded-md border border-line px-2 py-0.5 text-xs text-muted"
          >
            {tag}
          </span>
        ))}
      </div>

      {project.sows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-paper-raised/50 px-6 py-14 text-center animate-fade-up">
          <p className="font-display text-xl">No SOWs in this project</p>
          <p className="text-muted mt-2 text-sm">Add your first statement of work to this folder.</p>
          <button type="button" className="btn btn-primary mt-6" onClick={() => setCreateOpen(true)}>
            Add SOW
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-paper-raised animate-fade-up">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-paper/80 text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">SOW name</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium hidden md:table-cell">Version</th>
                <th className="px-4 py-3 font-medium hidden lg:table-cell">Docs</th>
              </tr>
            </thead>
            <tbody>
              {project.sows.map((sow) => (
                <tr key={sow.id} className="border-b border-line/70 last:border-0 hover:bg-paper/60">
                  <td className="px-4 py-3">
                    <Link
                      href={`/projects/${project.id}/sows/${sow.id}`}
                      className="font-medium text-ink hover:text-accent"
                    >
                      {sow.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={sow.status} />
                  </td>
                  <td className="px-4 py-3 text-muted hidden md:table-cell">{sow.version}</td>
                  <td className="px-4 py-3 text-muted hidden lg:table-cell">
                    {sow.documentCount || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-10 pt-6 border-t border-line">
        <button type="button" className="btn btn-danger" onClick={deleteProject}>
          Delete project
        </button>
      </div>

      <Modal
        open={renameOpen}
        title="Edit project"
        onClose={() => {
          setRenameOpen(false);
          setName(project.name);
          setDescription(project.description);
          setStatus(project.status);
          setClientId(project.clientId || "");
          setTagInput(project.tags.join(", "));
          setError("");
        }}
      >
        <form onSubmit={saveProject} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Project name</span>
            <input
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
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
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Status</span>
            <select className="field" value={status} onChange={(e) => setStatus(e.target.value)}>
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Client</span>
            <select
              className="field"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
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
            <span className="text-sm font-medium">Tags (comma-separated)</span>
            <input
              className="field"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="e.g. enterprise, renewal"
            />
          </label>
          {error && <p className="text-sm text-danger">{error}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setRenameOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={createOpen}
        title="Add SOW"
        onClose={() => {
          setCreateOpen(false);
          setError("");
        }}
      >
        <form onSubmit={createSow} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">SOW name</span>
            <input
              className="field"
              value={sowName}
              onChange={(e) => setSowName(e.target.value)}
              placeholder="e.g. Phase 1 Implementation"
              required
              autoFocus
            />
          </label>
          {error && <p className="text-sm text-danger">{error}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Creating…" : "Create SOW"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
