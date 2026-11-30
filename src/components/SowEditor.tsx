"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { formatDateTime } from "@/lib/dates";
import {
  CustomField,
  DELIVERABLE_STATUSES,
  MILESTONE_STATUSES,
  SOW_STATUSES,
} from "@/lib/types";

type DocumentItem = {
  id: string;
  fileName: string;
  label: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
};

type MilestoneItem = {
  id: string;
  title: string;
  dueDate: string;
  status: string;
  notes: string;
};

type DeliverableItem = {
  id: string;
  title: string;
  description: string;
  status: string;
  dueDate: string;
};

type ActivityItem = {
  id: string;
  action: string;
  detail: string;
  createdAt: string;
};

type SowData = {
  id: string;
  name: string;
  description: string;
  status: string;
  version: string;
  value: string;
  currency: string;
  startDate: string;
  endDate: string;
  notes: string;
  tags: string[];
  documents: DocumentItem[];
  customFields: CustomField[];
  milestones: MilestoneItem[];
  deliverables: DeliverableItem[];
  activity: ActivityItem[];
  project: { id: string; name: string; clientName: string | null };
};

export function SowEditor({ sow: initial }: { sow: SowData }) {
  const router = useRouter();
  const [sow, setSow] = useState(initial);
  const [form, setForm] = useState({
    name: initial.name,
    description: initial.description,
    status: initial.status,
    version: initial.version,
    value: initial.value,
    currency: initial.currency,
    startDate: initial.startDate,
    endDate: initial.endDate,
    notes: initial.notes,
  });
  const [tagInput, setTagInput] = useState(initial.tags.join(", "));
  const [customFields, setCustomFields] = useState<CustomField[]>(initial.customFields);
  const [milestones, setMilestones] = useState(initial.milestones);
  const [deliverables, setDeliverables] = useState(initial.deliverables);
  const [documents, setDocuments] = useState(initial.documents);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadLabel, setUploadLabel] = useState("");
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState(initial.name);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function setField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function save(e?: FormEvent, overrideName?: string) {
    e?.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);

    try {
      const tags = tagInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await fetch(`/api/sows/${sow.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          name: overrideName ?? form.name,
          tags,
          customFields: customFields.map((f) => ({
            label: f.label,
            value: f.value,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save SOW");
        return;
      }

      setSow((s) => ({
        ...s,
        ...data,
        project: s.project,
        documents: data.documents || s.documents,
        customFields: data.customFields || data.fields || [],
        milestones: data.milestones || s.milestones,
        deliverables: data.deliverables || s.deliverables,
        activity: s.activity,
        tags: data.tags?.map((t: { name: string }) => t.name) || tags,
      }));
      setForm({
        name: data.name,
        description: data.description,
        status: data.status,
        version: data.version,
        value: data.value,
        currency: data.currency,
        startDate: data.startDate,
        endDate: data.endDate,
        notes: data.notes,
      });
      setCustomFields(data.customFields || data.fields || []);
      setTagInput((data.tags || []).map((t: { name: string }) => t.name).join(", ") || tagInput);
      setRenameOpen(false);
      setMessage("Saved");
      router.refresh();
    } catch {
      setError("Unable to save changes");
    } finally {
      setSaving(false);
    }
  }

  async function renameSow(e: FormEvent) {
    e.preventDefault();
    setForm((f) => ({ ...f, name: renameValue }));
    await save(undefined, renameValue);
  }

  async function deleteSow() {
    if (!confirm(`Delete SOW "${sow.name}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/sows/${sow.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push(`/projects/${sow.project.id}`);
      router.refresh();
    }
  }

  function addCustomField() {
    setCustomFields((fields) => [
      ...fields,
      { id: `new_${Date.now()}`, label: "New field", value: "" },
    ]);
  }

  async function uploadDocument(e: FormEvent) {
    e.preventDefault();
    if (!uploadFile) return;
    setError("");
    setSaving(true);
    try {
      const body = new FormData();
      body.set("file", uploadFile);
      if (uploadLabel.trim()) body.set("label", uploadLabel.trim());
      const res = await fetch(`/api/sows/${sow.id}/documents`, {
        method: "POST",
        body,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed");
        return;
      }
      setDocuments((docs) => [data, ...docs]);
      setUploadFile(null);
      setUploadLabel("");
      setMessage("Document uploaded");
      router.refresh();
    } catch {
      setError("Unable to upload document");
    } finally {
      setSaving(false);
    }
  }

  async function deleteDocument(id: string) {
    if (!confirm("Delete this document?")) return;
    const res = await fetch(`/api/documents/${id}`, { method: "DELETE" });
    if (res.ok) {
      setDocuments((docs) => docs.filter((d) => d.id !== id));
      router.refresh();
    }
  }

  async function addMilestone() {
    const res = await fetch(`/api/sows/${sow.id}/milestones`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "New milestone" }),
    });
    const data = await res.json();
    if (res.ok) setMilestones((m) => [...m, data]);
  }

  async function updateMilestone(id: string, patch: Partial<MilestoneItem>) {
    const res = await fetch(`/api/milestones/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (res.ok) {
      setMilestones((items) => items.map((m) => (m.id === id ? data : m)));
    }
  }

  async function deleteMilestone(id: string) {
    const res = await fetch(`/api/milestones/${id}`, { method: "DELETE" });
    if (res.ok) setMilestones((items) => items.filter((m) => m.id !== id));
  }

  async function addDeliverable() {
    const res = await fetch(`/api/sows/${sow.id}/deliverables`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "New deliverable" }),
    });
    const data = await res.json();
    if (res.ok) setDeliverables((d) => [...d, data]);
  }

  async function updateDeliverable(id: string, patch: Partial<DeliverableItem>) {
    const res = await fetch(`/api/deliverables/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (res.ok) {
      setDeliverables((items) => items.map((d) => (d.id === id ? data : d)));
    }
  }

  async function deleteDeliverable(id: string) {
    const res = await fetch(`/api/deliverables/${id}`, { method: "DELETE" });
    if (res.ok) setDeliverables((items) => items.filter((d) => d.id !== id));
  }

  return (
    <AppShell
      title={sow.name}
      subtitle={`In project · ${sow.project.name}${
        sow.project.clientName ? ` · ${sow.project.clientName}` : ""
      }`}
      actions={
        <>
          <button type="button" className="btn btn-secondary" onClick={() => setRenameOpen(true)}>
            Rename SOW
          </button>
          <button type="submit" form="sow-form" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </>
      }
    >
      <div className="mb-6 flex flex-wrap items-center gap-3 animate-fade-up">
        <Link
          href={`/projects/${sow.project.id}`}
          className="text-sm text-accent hover:underline"
        >
          ← {sow.project.name}
        </Link>
        {message && <span className="text-sm text-accent">{message}</span>}
        {error && <span className="text-sm text-danger">{error}</span>}
      </div>

      <div className="grid lg:grid-cols-[1fr_280px] gap-8">
        <div className="space-y-8 animate-fade-up stagger-1">
          <form id="sow-form" onSubmit={save} className="space-y-8">
            <section className="rounded-xl border border-line bg-paper-raised p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-lg">Core details</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-sm font-medium">Description</span>
                  <textarea
                    className="field min-h-[100px] resize-y"
                    value={form.description}
                    onChange={(e) => setField("description", e.target.value)}
                    placeholder="What this SOW covers"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium">Status</span>
                  <select
                    className="field"
                    value={form.status}
                    onChange={(e) => setField("status", e.target.value)}
                  >
                    {SOW_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium">Version</span>
                  <input
                    className="field"
                    value={form.version}
                    onChange={(e) => setField("version", e.target.value)}
                  />
                </label>
                <div className="grid grid-cols-[1fr_5.5rem] gap-2">
                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium">Value</span>
                    <input
                      className="field"
                      value={form.value}
                      onChange={(e) => setField("value", e.target.value)}
                      placeholder="Amount"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium">Currency</span>
                    <input
                      className="field"
                      value={form.currency}
                      onChange={(e) => setField("currency", e.target.value)}
                    />
                  </label>
                </div>
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium">Tags</span>
                  <input
                    className="field"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    placeholder="comma-separated"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium">Start date</span>
                  <input
                    className="field"
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setField("startDate", e.target.value)}
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium">End date</span>
                  <input
                    className="field"
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setField("endDate", e.target.value)}
                  />
                </label>
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-sm font-medium">Notes</span>
                  <textarea
                    className="field min-h-[88px] resize-y"
                    value={form.notes}
                    onChange={(e) => setField("notes", e.target.value)}
                  />
                </label>
              </div>
            </section>

            <section className="rounded-xl border border-line bg-paper-raised p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg">Custom fields</h2>
                <button type="button" className="btn btn-secondary" onClick={addCustomField}>
                  + Add field
                </button>
              </div>
              {customFields.length === 0 ? (
                <p className="text-sm text-muted">
                  Add any extra SOW-related fields — scope tags, PO numbers, owners, etc.
                </p>
              ) : (
                <ul className="space-y-3">
                  {customFields.map((field) => (
                    <li
                      key={field.id}
                      className="grid sm:grid-cols-[1fr_1.4fr_auto] gap-2 items-end"
                    >
                      <label className="block space-y-1.5">
                        <span className="text-xs font-medium text-muted">Label</span>
                        <input
                          className="field"
                          value={field.label}
                          onChange={(e) =>
                            setCustomFields((fields) =>
                              fields.map((f) =>
                                f.id === field.id ? { ...f, label: e.target.value } : f
                              )
                            )
                          }
                        />
                      </label>
                      <label className="block space-y-1.5">
                        <span className="text-xs font-medium text-muted">Value</span>
                        <input
                          className="field"
                          value={field.value}
                          onChange={(e) =>
                            setCustomFields((fields) =>
                              fields.map((f) =>
                                f.id === field.id ? { ...f, value: e.target.value } : f
                              )
                            )
                          }
                        />
                      </label>
                      <button
                        type="button"
                        className="btn btn-ghost text-danger mb-0.5"
                        onClick={() =>
                          setCustomFields((fields) => fields.filter((f) => f.id !== field.id))
                        }
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </form>

          <section className="rounded-xl border border-line bg-paper-raised p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg">Documents</h2>
            {documents.length === 0 ? (
              <p className="text-sm text-muted">No documents yet</p>
            ) : (
              <ul className="space-y-2">
                {documents.map((doc) => (
                  <li
                    key={doc.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line px-3 py-2"
                  >
                    <div className="min-w-0">
                      <a
                        href={`/api/documents/${doc.id}/file`}
                        className="text-accent hover:underline font-medium text-sm"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {doc.fileName}
                      </a>
                      {doc.label ? (
                        <span className="ml-2 text-xs text-muted">{doc.label}</span>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost text-danger text-sm"
                      onClick={() => deleteDocument(doc.id)}
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <form onSubmit={uploadDocument} className="grid sm:grid-cols-[1fr_1fr_auto] gap-2 items-end">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Upload file</span>
                <input
                  className="field"
                  type="file"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Label</span>
                <input
                  className="field"
                  value={uploadLabel}
                  onChange={(e) => setUploadLabel(e.target.value)}
                  placeholder="Optional"
                />
              </label>
              <button
                type="submit"
                className="btn btn-secondary"
                disabled={!uploadFile || saving}
              >
                Upload
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-line bg-paper-raised p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg">Milestones</h2>
              <button type="button" className="btn btn-secondary" onClick={addMilestone}>
                + Add
              </button>
            </div>
            {milestones.length === 0 ? (
              <p className="text-sm text-muted">No milestones</p>
            ) : (
              <ul className="space-y-3">
                {milestones.map((m) => (
                  <li key={m.id} className="grid sm:grid-cols-[1fr_8rem_8rem_auto] gap-2 items-end">
                    <input
                      className="field"
                      value={m.title}
                      onChange={(e) =>
                        setMilestones((items) =>
                          items.map((x) => (x.id === m.id ? { ...x, title: e.target.value } : x))
                        )
                      }
                      onBlur={() => updateMilestone(m.id, { title: m.title })}
                    />
                    <input
                      className="field"
                      type="date"
                      value={m.dueDate}
                      onChange={(e) => {
                        const dueDate = e.target.value;
                        setMilestones((items) =>
                          items.map((x) => (x.id === m.id ? { ...x, dueDate } : x))
                        );
                        updateMilestone(m.id, { dueDate });
                      }}
                    />
                    <select
                      className="field"
                      value={m.status}
                      onChange={(e) => {
                        const status = e.target.value;
                        setMilestones((items) =>
                          items.map((x) => (x.id === m.id ? { ...x, status } : x))
                        );
                        updateMilestone(m.id, { status });
                      }}
                    >
                      {MILESTONE_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-ghost text-danger"
                      onClick={() => deleteMilestone(m.id)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-line bg-paper-raised p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg">Deliverables</h2>
              <button type="button" className="btn btn-secondary" onClick={addDeliverable}>
                + Add
              </button>
            </div>
            {deliverables.length === 0 ? (
              <p className="text-sm text-muted">No deliverables</p>
            ) : (
              <ul className="space-y-3">
                {deliverables.map((d) => (
                  <li key={d.id} className="grid sm:grid-cols-[1fr_8rem_8rem_auto] gap-2 items-end">
                    <input
                      className="field"
                      value={d.title}
                      onChange={(e) =>
                        setDeliverables((items) =>
                          items.map((x) => (x.id === d.id ? { ...x, title: e.target.value } : x))
                        )
                      }
                      onBlur={() => updateDeliverable(d.id, { title: d.title })}
                    />
                    <input
                      className="field"
                      type="date"
                      value={d.dueDate}
                      onChange={(e) => {
                        const dueDate = e.target.value;
                        setDeliverables((items) =>
                          items.map((x) => (x.id === d.id ? { ...x, dueDate } : x))
                        );
                        updateDeliverable(d.id, { dueDate });
                      }}
                    />
                    <select
                      className="field"
                      value={d.status}
                      onChange={(e) => {
                        const status = e.target.value;
                        setDeliverables((items) =>
                          items.map((x) => (x.id === d.id ? { ...x, status } : x))
                        );
                        updateDeliverable(d.id, { status });
                      }}
                    >
                      {DELIVERABLE_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-ghost text-danger"
                      onClick={() => deleteDeliverable(d.id)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="pt-2 border-t border-line">
            <button type="button" className="btn btn-danger" onClick={deleteSow}>
              Delete SOW
            </button>
          </div>
        </div>

        <aside className="space-y-3 animate-fade-up stagger-2">
          <h2 className="font-display text-lg">Activity</h2>
          {sow.activity.length === 0 ? (
            <p className="text-sm text-muted">No activity yet</p>
          ) : (
            <ul className="space-y-2">
              {sow.activity.map((a) => (
                <li
                  key={a.id}
                  className="rounded-lg border border-line bg-paper-raised px-3 py-2 text-sm"
                >
                  <p className="font-medium text-ink">{a.action.replace(/_/g, " ")}</p>
                  <p className="text-xs text-muted mt-1">{formatDateTime(a.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      <Modal
        open={renameOpen}
        title="Rename SOW"
        onClose={() => {
          setRenameOpen(false);
          setRenameValue(form.name);
        }}
      >
        <form onSubmit={renameSow} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">SOW name</span>
            <input
              className="field"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              required
              autoFocus
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setRenameOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving…" : "Rename"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
