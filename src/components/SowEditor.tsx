"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import {
  IconArrowLeft,
  IconDownload,
  IconEye,
  IconFile,
  IconPencil,
  IconTrash,
  IconUpload,
  IconX,
} from "@/components/Icons";
import { Modal } from "@/components/Modal";
import { ButtonBusy } from "@/components/Spinner";
import { startRouteChange } from "@/lib/navigation";
import { notify } from "@/lib/toast";
import {
  DATABASE_OPTIONS,
  TECHNOLOGY_OPTIONS,
  parseBusinessRequirement,
} from "@/lib/types";

type DocumentItem = {
  id: string;
  fileName: string;
  label: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
};

type SowData = {
  id: string;
  name: string;
  documents: DocumentItem[];
  businessRequirement: string;
  technology: string;
  databaseUsed: string;
  summaryFlow: string;
  features: string;
  project: { id: string; name: string; clientName: string | null };
};

type DetailsState = {
  businessRequirement: string;
  technology: string;
  databaseUsed: string;
  summaryFlow: string;
  features: string;
};

type EditSection =
  | "businessRequirement"
  | "technology"
  | "databaseUsed"
  | "summaryFlow"
  | "features"
  | null;

function formatBytes(bytes: number) {
  if (!bytes || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileExt(name: string) {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i + 1).toUpperCase() : "FILE";
}

function featurePoints(features: string) {
  return features
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function isImageDoc(doc: Pick<DocumentItem, "mimeType" | "fileName">) {
  if (doc.mimeType.startsWith("image/")) return true;
  return /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(doc.fileName);
}

function isPdfDoc(doc: Pick<DocumentItem, "mimeType" | "fileName">) {
  if (doc.mimeType === "application/pdf") return true;
  return /\.pdf$/i.test(doc.fileName);
}

function isTextDoc(doc: Pick<DocumentItem, "mimeType" | "fileName">) {
  if (doc.mimeType.startsWith("text/")) return true;
  return /\.(txt|md|csv|json|log)$/i.test(doc.fileName);
}

function canInlinePreview(doc: Pick<DocumentItem, "mimeType" | "fileName">) {
  return isImageDoc(doc) || isPdfDoc(doc) || isTextDoc(doc);
}

function fileUrl(id: string, download = false) {
  return `/api/documents/${id}/file${download ? "?download=1" : ""}`;
}

function DetailBlock({
  label,
  onEdit,
  children,
  empty,
}: {
  label: string;
  onEdit: () => void;
  children: React.ReactNode;
  empty?: boolean;
}) {
  return (
    <div className="rounded-xl border border-line bg-paper px-4 py-3.5">
      <div className="flex items-start justify-between gap-3 mb-2">
        <h3 className="font-ui text-sm font-semibold text-ink">{label}</h3>
        <button
          type="button"
          className="icon-btn"
          onClick={onEdit}
          aria-label={`Edit ${label}`}
          title={`Edit ${label}`}
        >
          <IconPencil className="h-4 w-4" />
        </button>
      </div>
      {empty ? <p className="text-sm text-muted">Not set yet</p> : children}
    </div>
  );
}

export function SowEditor({ sow: initial }: { sow: SowData }) {
  const router = useRouter();
  const [sow, setSow] = useState(initial);
  const [details, setDetails] = useState<DetailsState>({
    businessRequirement: initial.businessRequirement,
    technology: initial.technology,
    databaseUsed: initial.databaseUsed,
    summaryFlow: initial.summaryFlow,
    features: initial.features,
  });
  const [documents, setDocuments] = useState(initial.documents);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState(initial.name);
  const [editSection, setEditSection] = useState<EditSection>(null);
  const [draft, setDraft] = useState<DetailsState>(details);
  const [saving, setSaving] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [textPreview, setTextPreview] = useState<string | null>(null);
  const [textPreviewLoading, setTextPreviewLoading] = useState(false);

  const featureList = featurePoints(details.features);

  useEffect(() => {
    if (!previewDoc || !isTextDoc(previewDoc)) {
      setTextPreview(null);
      setTextPreviewLoading(false);
      return;
    }

    let cancelled = false;
    setTextPreviewLoading(true);
    setTextPreview(null);

    fetch(fileUrl(previewDoc.id))
      .then((res) => res.text())
      .then((text) => {
        if (!cancelled) setTextPreview(text);
      })
      .catch(() => {
        if (!cancelled) setTextPreview("Unable to load preview.");
      })
      .finally(() => {
        if (!cancelled) setTextPreviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [previewDoc]);

  useEffect(() => {
    if (!uploadFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(uploadFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [uploadFile]);

  function clearSelectedFile() {
    setUploadFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function openEdit(section: Exclude<EditSection, null>) {
    setDraft({
      businessRequirement: details.businessRequirement,
      technology: details.technology,
      databaseUsed: details.databaseUsed,
      summaryFlow: details.summaryFlow,
      features: details.features,
    });
    setEditSection(section);
  }

  function closeEdit() {
    setEditSection(null);
  }

  async function patchDetails(partial: Partial<DetailsState>, successMessage: string) {
    setSaving(true);
    try {
      const res = await fetch(`/api/sows/${sow.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(partial),
      });
      const data = await res.json();
      if (!res.ok) {
        notify.error(data.error || "Could not save");
        return false;
      }

      const next: DetailsState = {
        businessRequirement:
          partial.businessRequirement ??
          (typeof data.businessRequirement === "string"
            ? data.businessRequirement
            : typeof data.businessRequirements === "string"
              ? parseBusinessRequirement(data.businessRequirements)
              : details.businessRequirement),
        technology:
          partial.technology ??
          (typeof data.technology === "string" ? data.technology : details.technology),
        databaseUsed:
          partial.databaseUsed ??
          (typeof data.databaseUsed === "string" ? data.databaseUsed : details.databaseUsed),
        summaryFlow:
          partial.summaryFlow ??
          (typeof data.summaryFlow === "string" ? data.summaryFlow : details.summaryFlow),
        features:
          partial.features ??
          (typeof data.features === "string" ? data.features : details.features),
      };

      setDetails(next);
      notify.success(successMessage);
      router.refresh();
      return true;
    } catch {
      notify.error("Unable to save");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function saveSection(e: FormEvent) {
    e.preventDefault();
    if (!editSection) return;

    let partial: Partial<DetailsState> = {};
    let message = "Saved";

    if (editSection === "businessRequirement") {
      partial = { businessRequirement: draft.businessRequirement.trim() };
      message = "Business requirement updated";
    } else if (editSection === "technology") {
      partial = { technology: draft.technology };
      message = "Technology updated";
    } else if (editSection === "databaseUsed") {
      partial = { databaseUsed: draft.databaseUsed };
      message = "Database updated";
    } else if (editSection === "summaryFlow") {
      partial = { summaryFlow: draft.summaryFlow };
      message = "Summary / flow updated";
    } else if (editSection === "features") {
      partial = { features: draft.features };
      message = "Features updated";
    }

    const ok = await patchDetails(partial, message);
    if (ok) closeEdit();
  }

  async function renameSow(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/sows/${sow.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: renameValue.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify.error(data.error || "Could not rename");
        return;
      }
      setSow((s) => ({ ...s, name: data.name }));
      setRenameOpen(false);
      notify.success("SOW renamed");
      router.refresh();
    } catch {
      notify.error("Unable to rename");
    } finally {
      setSaving(false);
    }
  }

  async function deleteSow() {
    if (!confirm(`Delete SOW "${sow.name}"? This cannot be undone.`)) return;
    setSaving(true);
    startRouteChange();
    const res = await fetch(`/api/sows/${sow.id}`, { method: "DELETE" });
    if (res.ok) {
      notify.success("SOW deleted");
      router.push(`/projects/${sow.project.id}`);
      router.refresh();
    } else {
      setSaving(false);
      notify.error("Could not delete SOW");
    }
  }

  async function uploadDocument(e: FormEvent) {
    e.preventDefault();
    if (!uploadFile) return;
    setSaving(true);
    try {
      const body = new FormData();
      body.set("file", uploadFile);
      const res = await fetch(`/api/sows/${sow.id}/documents`, {
        method: "POST",
        body,
      });
      const data = await res.json();
      if (!res.ok) {
        notify.error(data.error || "Upload failed");
        return;
      }
      setDocuments((docs) => [data, ...docs]);
      clearSelectedFile();
      notify.success("Document uploaded");
      router.refresh();
    } catch {
      notify.error("Unable to upload document");
    } finally {
      setSaving(false);
    }
  }

  async function deleteDocument(id: string) {
    if (!confirm("Delete this document?")) return;
    const res = await fetch(`/api/documents/${id}`, { method: "DELETE" });
    if (res.ok) {
      setDocuments((docs) => docs.filter((d) => d.id !== id));
      if (previewDoc?.id === id) setPreviewDoc(null);
      notify.success("Document deleted");
      router.refresh();
    } else {
      notify.error("Could not delete document");
    }
  }

  const editTitle =
    editSection === "businessRequirement"
      ? "Edit business requirement"
      : editSection === "technology"
        ? "Edit technology"
        : editSection === "databaseUsed"
          ? "Edit database used"
          : editSection === "summaryFlow"
            ? "Edit summary / flow"
            : editSection === "features"
              ? "Edit features"
              : "";

  return (
    <AppShell
      title={sow.name}
      subtitle={
        <>
          <p>In project · {sow.project.name}</p>
          {sow.project.clientName ? (
            <p className="font-ui text-sm font-semibold text-ink">
              Client · {sow.project.clientName}
            </p>
          ) : null}
          {details.summaryFlow.trim() ? (
            <p className="text-sm text-ink-soft whitespace-pre-wrap">
              {details.summaryFlow}
            </p>
          ) : null}
        </>
      }
      actions={
        <button type="button" className="btn btn-secondary" onClick={() => setRenameOpen(true)}>
          <IconPencil className="h-4 w-4" />
          Rename
        </button>
      }
    >
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link
          href={`/projects/${sow.project.id}`}
          className="back-link inline-flex flex-row items-center gap-1.5"
        >
          <IconArrowLeft className="h-4 w-4 shrink-0" />
          <span>{sow.project.name}</span>
        </Link>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)] gap-6 items-start min-w-0">
        <section className="rounded-2xl border border-line bg-paper-raised p-5 sm:p-6 space-y-4 order-2 lg:order-1">
          <div>
            <h2 className="font-display text-lg text-ink">SOW details</h2>
            <p className="text-sm text-muted mt-1">
              Review the details below. Use the pencil to edit any field.
            </p>
          </div>

          <DetailBlock
            label="Business requirement"
            onEdit={() => openEdit("businessRequirement")}
            empty={!details.businessRequirement.trim()}
          >
            <p className="text-sm text-ink whitespace-pre-wrap leading-relaxed">
              {details.businessRequirement}
            </p>
          </DetailBlock>

          <div className="grid sm:grid-cols-2 gap-4">
            <DetailBlock
              label="Technology"
              onEdit={() => openEdit("technology")}
              empty={!details.technology}
            >
              <p className="text-sm text-ink">{details.technology}</p>
            </DetailBlock>

            <DetailBlock
              label="Database used"
              onEdit={() => openEdit("databaseUsed")}
              empty={!details.databaseUsed}
            >
              <p className="text-sm text-ink">{details.databaseUsed}</p>
            </DetailBlock>
          </div>

          <DetailBlock
            label="Summary / flow"
            onEdit={() => openEdit("summaryFlow")}
            empty={!details.summaryFlow.trim()}
          >
            <p className="text-sm text-ink whitespace-pre-wrap leading-relaxed">
              {details.summaryFlow}
            </p>
          </DetailBlock>

          <DetailBlock
            label="Features to cover"
            onEdit={() => openEdit("features")}
            empty={featureList.length === 0}
          >
            <ul className="space-y-1.5 list-disc list-inside">
              {featureList.map((point, index) => (
                <li key={`feature-${index}`} className="text-sm text-ink">
                  {point}
                </li>
              ))}
            </ul>
          </DetailBlock>
        </section>

        <aside className="rounded-2xl border border-line bg-paper-raised p-5 space-y-4 order-1 lg:order-2 lg:sticky lg:top-24">
          <div>
            <h2 className="font-display text-lg text-ink">Documents</h2>
            <p className="text-sm text-muted mt-1">
              {documents.length === 0
                ? "Upload the SOW document for this project."
                : `${documents.length} file${documents.length === 1 ? "" : "s"}`}
            </p>
          </div>

          {documents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-surface-2/50 px-4 py-8 text-center">
              <p className="text-sm text-muted">No documents yet</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {documents.map((doc) => (
                <li
                  key={doc.id}
                  className="group rounded-xl border border-line bg-paper px-3 py-3 transition hover:border-line-strong"
                >
                  <div className="flex gap-3 items-start">
                    <span
                      className="mt-0.5 shrink-0 rounded-md bg-crimson-soft px-1.5 py-1 text-[10px] font-semibold tracking-wide text-crimson"
                      title={doc.mimeType}
                    >
                      {fileExt(doc.fileName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(doc)}
                        className="block w-full text-left text-sm font-medium text-ink leading-snug break-words hover:text-crimson"
                        title={`Preview ${doc.fileName}`}
                      >
                        {doc.label || doc.fileName}
                      </button>
                      {formatBytes(doc.sizeBytes) && (
                        <p className="text-xs text-muted mt-0.5">{formatBytes(doc.sizeBytes)}</p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-ui">
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                        >
                          <IconEye className="h-3.5 w-3.5" />
                          Preview
                        </button>
                        <a
                          href={fileUrl(doc.id, true)}
                          className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink"
                        >
                          <IconDownload className="h-3.5 w-3.5" />
                          Download
                        </a>
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 text-xs text-danger hover:underline"
                          onClick={() => deleteDocument(doc.id)}
                        >
                          <IconTrash className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={uploadDocument} className="space-y-3 pt-3 border-t border-line">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <label className="btn btn-secondary flex-1 cursor-pointer text-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="sr-only"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                />
                <IconUpload className="h-4 w-4" />
                {uploadFile ? "Change file" : "Choose file"}
              </label>
              <button
                type="submit"
                className="btn btn-primary sm:shrink-0"
                disabled={!uploadFile || saving}
              >
                {saving && uploadFile ? (
                  <ButtonBusy label="Uploading…" />
                ) : (
                  <>
                    <IconUpload className="h-4 w-4" />
                    Upload
                  </>
                )}
              </button>
            </div>

            {uploadFile && previewUrl ? (
              <div className="rounded-xl border border-crimson/25 bg-crimson-soft/40 overflow-hidden animate-fade-in">
                <div className="flex items-start gap-3 px-3 py-3">
                  <span className="mt-0.5 shrink-0 rounded-md bg-paper-raised px-1.5 py-1 text-[10px] font-semibold tracking-wide text-crimson border border-line">
                    {fileExt(uploadFile.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink leading-snug break-words">
                      {uploadFile.name}
                    </p>
                    <p className="text-xs text-muted mt-0.5">
                      Ready to upload · {formatBytes(uploadFile.size) || "—"}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="icon-btn shrink-0"
                    aria-label="Clear selected file"
                    onClick={clearSelectedFile}
                  >
                    <IconX className="h-4 w-4" />
                  </button>
                </div>

                {uploadFile.type.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt={`Preview of ${uploadFile.name}`}
                    className="w-full max-h-48 object-contain bg-paper border-t border-line"
                  />
                ) : uploadFile.type === "application/pdf" ? (
                  <iframe
                    src={previewUrl}
                    title={`Preview of ${uploadFile.name}`}
                    className="w-full h-52 border-t border-line bg-paper"
                  />
                ) : (
                  <div className="border-t border-line px-3 py-4 text-center bg-paper/70">
                    <p className="text-xs text-muted">
                      Preview not available for this file type. You can still upload it.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted">No file selected</p>
            )}
          </form>
        </aside>
      </div>

      <div className="mt-10 pt-6 border-t border-line">
        <button type="button" className="btn btn-danger" onClick={deleteSow} disabled={saving}>
          {saving ? <ButtonBusy label="Deleting…" /> : (
            <>
              <IconTrash className="h-4 w-4" />
              Delete SOW
            </>
          )}
        </button>
      </div>

      <Modal
        open={!!previewDoc}
        title={previewDoc ? previewDoc.label || previewDoc.fileName : "Preview"}
        onClose={() => setPreviewDoc(null)}
        size="xl"
      >
        {previewDoc && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 font-ui text-xs text-muted">
              <span>
                {fileExt(previewDoc.fileName)}
                {formatBytes(previewDoc.sizeBytes)
                  ? ` · ${formatBytes(previewDoc.sizeBytes)}`
                  : ""}
              </span>
              <div className="flex items-center gap-2">
                <a href={fileUrl(previewDoc.id, true)} className="btn btn-secondary text-sm py-2">
                  <IconDownload className="h-4 w-4" />
                  Download
                </a>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-line bg-surface-2/40 min-h-[200px] sm:min-h-[320px]">
              {isImageDoc(previewDoc) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={fileUrl(previewDoc.id)}
                  alt={previewDoc.fileName}
                  className="mx-auto max-h-[50vh] sm:max-h-[70vh] w-auto max-w-full object-contain p-3"
                />
              ) : isPdfDoc(previewDoc) ? (
                <iframe
                  src={fileUrl(previewDoc.id)}
                  title={previewDoc.fileName}
                  className="h-[50vh] sm:h-[70vh] w-full bg-paper"
                />
              ) : isTextDoc(previewDoc) ? (
                <div className="max-h-[70vh] overflow-auto p-4">
                  {textPreviewLoading ? (
                    <p className="text-sm text-muted inline-flex items-center gap-2">
                      <ButtonBusy label="Loading preview…" />
                    </p>
                  ) : (
                    <pre className="whitespace-pre-wrap break-words text-sm text-ink font-ui leading-relaxed">
                      {textPreview}
                    </pre>
                  )}
                </div>
              ) : (
                <div className="flex h-[320px] flex-col items-center justify-center gap-3 px-6 text-center">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-crimson-soft text-crimson">
                    <IconFile className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-ink font-ui">
                      Inline preview isn’t available for this file type
                    </p>
                    <p className="mt-1 text-xs text-muted max-w-sm">
                      Word, Excel, and similar files can’t be shown here. Download the file to open
                      it locally.
                    </p>
                  </div>
                  <a href={fileUrl(previewDoc.id, true)} className="btn btn-primary">
                    <IconDownload className="h-4 w-4" />
                    Download file
                  </a>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={renameOpen}
        title="Rename SOW"
        onClose={() => {
          setRenameOpen(false);
          setRenameValue(sow.name);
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
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setRenameOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <ButtonBusy label="Saving…" /> : "Rename"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!editSection}
        title={editTitle}
        onClose={closeEdit}
        size={
          editSection === "summaryFlow" ||
          editSection === "features" ||
          editSection === "businessRequirement"
            ? "lg"
            : "md"
        }
      >
        <form onSubmit={saveSection} className="space-y-4">
          {editSection === "businessRequirement" && (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Business requirement</span>
              <textarea
                className="field min-h-36 resize-y"
                value={draft.businessRequirement}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, businessRequirement: e.target.value }))
                }
                placeholder="Describe the business requirement…"
                autoFocus
              />
            </label>
          )}

          {editSection === "technology" && (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Technology</span>
              <select
                className="field"
                value={draft.technology}
                onChange={(e) => setDraft((d) => ({ ...d, technology: e.target.value }))}
                autoFocus
              >
                <option value="">Select…</option>
                {TECHNOLOGY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          )}

          {editSection === "databaseUsed" && (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Database used</span>
              <select
                className="field"
                value={draft.databaseUsed}
                onChange={(e) => setDraft((d) => ({ ...d, databaseUsed: e.target.value }))}
                autoFocus
              >
                <option value="">Select…</option>
                {DATABASE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          )}

          {editSection === "summaryFlow" && (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Summary / flow</span>
              <textarea
                className="field min-h-36 resize-y"
                value={draft.summaryFlow}
                onChange={(e) => setDraft((d) => ({ ...d, summaryFlow: e.target.value }))}
                placeholder="Describe the overall summary and process flow…"
                autoFocus
              />
            </label>
          )}

          {editSection === "features" && (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Features to cover</span>
              <p className="text-xs text-muted">One feature per line</p>
              <textarea
                className="field min-h-40 resize-y"
                value={draft.features}
                onChange={(e) => setDraft((d) => ({ ...d, features: e.target.value }))}
                placeholder={"Login and access control\nDashboard reporting\nDocument upload"}
                autoFocus
              />
            </label>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={closeEdit}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <ButtonBusy label="Saving…" /> : "Save"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
