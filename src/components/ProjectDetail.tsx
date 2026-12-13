"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import {
  IconArrowLeft,
  IconChevronRight,
  IconPencil,
  IconPlus,
  IconTrash,
} from "@/components/Icons";
import { Modal } from "@/components/Modal";
import { StatusBadge } from "@/components/StatusBadge";
import { ButtonBusy } from "@/components/Spinner";
import { formatDate } from "@/lib/dates";
import { startRouteChange } from "@/lib/navigation";
import { notify } from "@/lib/toast";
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
  const [saving, setSaving] = useState(false);

  async function saveProject(e: FormEvent) {
    e.preventDefault();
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
        notify.error(data.error || "Could not update project");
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
      notify.success("Project updated");
      router.refresh();
    } catch {
      notify.error("Unable to update project");
    } finally {
      setSaving(false);
    }
  }

  async function createSow(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/sows`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: sowName }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify.error(data.error || "Could not create SOW");
        return;
      }
      setCreateOpen(false);
      setSowName("");
      notify.success("SOW created");
      startRouteChange();
      router.push(`/projects/${project.id}/sows/${data.id}`);
      router.refresh();
    } catch {
      notify.error("Unable to create SOW");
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
    setSaving(true);
    startRouteChange();
    const res = await fetch(`/api/projects/${project.id}`, { method: "DELETE" });
    if (res.ok) {
      notify.success("Project deleted");
      router.push("/");
      router.refresh();
    } else {
      setSaving(false);
      notify.error("Could not delete project");
    }
  }

  return (
    <AppShell
      title={project.name}
      subtitle={
        <>
          {project.clientName ? (
            <p className="font-ui text-sm font-semibold text-ink">
              Client · {project.clientName}
            </p>
          ) : null}
          <p>
            {project.description ||
              `${project.sowCount} SOW${project.sowCount === 1 ? "" : "s"} in this project folder`}
          </p>
        </>
      }
      actions={
        <>
          <button type="button" className="btn btn-secondary" onClick={() => setRenameOpen(true)}>
            <IconPencil className="h-4 w-4" />
            Edit project
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
            <IconPlus className="h-4 w-4" />
            Add SOW
          </button>
        </>
      }
    >
      <div className="mb-6 flex flex-nowrap items-center gap-2 sm:gap-3 overflow-x-auto animate-fade-up font-ui">
        <Link
          href="/"
          className="back-link inline-flex flex-row items-center gap-1.5 shrink-0"
        >
          <IconArrowLeft className="h-4 w-4 shrink-0" />
          <span>All projects</span>
        </Link>
        <span className="text-muted/40 shrink-0" aria-hidden>
          |
        </span>
        <StatusBadge status={project.status} />
        {project.tags.length > 0 ? (
          <>
            <span className="text-muted/40 shrink-0" aria-hidden>
              |
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {project.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-line px-2 py-0.5 text-xs text-muted whitespace-nowrap"
                >
                  {tag}
                </span>
              ))}
            </div>
          </>
        ) : (
          <>
            <span className="text-muted/40 shrink-0" aria-hidden>
              |
            </span>
            <span className="text-xs text-muted whitespace-nowrap shrink-0">
              {project.sowCount} SOW{project.sowCount === 1 ? "" : "s"}
            </span>
          </>
        )}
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
        <>
          <ul className="md:hidden space-y-3 animate-fade-up">
            {project.sows.map((sow) => (
              <li key={sow.id}>
                <Link
                  href={`/projects/${project.id}/sows/${sow.id}`}
                  className="block rounded-xl border border-line bg-paper-raised p-4 shadow-[var(--shadow-card)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-lg text-ink break-words min-w-0">{sow.name}</h2>
                    <IconChevronRight className="h-4 w-4 text-muted shrink-0 mt-1" />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <StatusBadge status={sow.status} />
                    <span>{sow.version}</span>
                    <span>
                      {sow.documentCount || 0} doc{sow.documentCount === 1 ? "" : "s"}
                    </span>
                    <span>Updated {formatDate(sow.updatedAt)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden md:block overflow-x-auto rounded-xl border border-line bg-paper-raised animate-fade-up">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-line bg-paper/80 text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">SOW name</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Version</th>
                  <th className="px-4 py-3 font-medium">Docs</th>
                </tr>
              </thead>
              <tbody>
                {project.sows.map((sow) => (
                  <tr key={sow.id} className="border-b border-line/70 last:border-0 hover:bg-paper/60">
                    <td className="px-4 py-3">
                      <Link
                        href={`/projects/${project.id}/sows/${sow.id}`}
                        className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-accent"
                      >
                        {sow.name}
                        <IconChevronRight className="h-3.5 w-3.5 text-muted" />
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={sow.status} />
                    </td>
                    <td className="px-4 py-3 text-muted">{sow.version}</td>
                    <td className="px-4 py-3 text-muted">{sow.documentCount || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="mt-10 pt-6 border-t border-line">
        <button type="button" className="btn btn-danger" onClick={deleteProject} disabled={saving}>
          {saving ? <ButtonBusy label="Deleting…" /> : (
            <>
              <IconTrash className="h-4 w-4" />
              Delete project
            </>
          )}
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
              <option value="">Select client…</option>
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
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setRenameOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <ButtonBusy label="Saving…" /> : "Save"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={createOpen}
        title="Add SOW"
        onClose={() => {
          setCreateOpen(false);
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
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <ButtonBusy label="Creating…" /> : "Create SOW"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
