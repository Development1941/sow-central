"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { IconPlus, IconTrash, IconUsers } from "@/components/Icons";
import { Modal } from "@/components/Modal";
import { ButtonBusy } from "@/components/Spinner";
import { formatDate } from "@/lib/dates";
import { notify } from "@/lib/toast";

type ContactSummary = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
};

type ClientSummary = {
  id: string;
  name: string;
  website: string;
  notes: string;
  projectCount: number;
  contactCount: number;
  contacts: ContactSummary[];
  updatedAt: string;
};

export function ClientsPage({ clients: initial }: { clients: ClientSummary[] }) {
  const router = useRouter();
  const [clients, setClients] = useState(initial);
  const [open, setOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [notes, setNotes] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactRole, setContactRole] = useState("");
  const [saving, setSaving] = useState(false);

  async function createClient(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, website, notes }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify.error(data.error || "Could not create client");
        return;
      }
      setClients((list) => [
        {
          ...data,
          projectCount: 0,
          contactCount: 0,
          contacts: [],
          updatedAt: data.updatedAt || new Date().toISOString(),
        },
        ...list,
      ]);
      setOpen(false);
      setName("");
      setWebsite("");
      setNotes("");
      notify.success("Client created");
      router.refresh();
    } catch {
      notify.error("Unable to create client");
    } finally {
      setSaving(false);
    }
  }

  async function createContact(e: FormEvent) {
    e.preventDefault();
    if (!contactOpen) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/clients/${contactOpen}/contacts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: contactName,
          email: contactEmail,
          phone: contactPhone,
          role: contactRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify.error(data.error || "Could not create contact");
        return;
      }
      setClients((list) =>
        list.map((c) =>
          c.id === contactOpen
            ? {
                ...c,
                contactCount: c.contactCount + 1,
                contacts: [...c.contacts, data],
              }
            : c
        )
      );
      setContactOpen(null);
      setContactName("");
      setContactEmail("");
      setContactPhone("");
      setContactRole("");
      notify.success("Contact added");
      router.refresh();
    } catch {
      notify.error("Unable to create contact");
    } finally {
      setSaving(false);
    }
  }

  async function deleteClient(id: string, clientName: string) {
    if (!confirm(`Delete client "${clientName}"? Projects will be unlinked.`)) return;
    const res = await fetch(`/api/clients/${id}`, { method: "DELETE" });
    if (res.ok) {
      setClients((list) => list.filter((c) => c.id !== id));
      notify.success("Client deleted");
      router.refresh();
    } else {
      notify.error("Could not delete client");
    }
  }

  return (
    <AppShell
      title="Clients"
      subtitle="Companies linked to projects. Add contacts for each client."
      actions={
        <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
          <IconPlus className="h-4 w-4" />
          New client
        </button>
      }
    >
      {clients.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-paper-raised/50 px-6 py-16 text-center">
          <p className="font-display text-xl">No clients yet</p>
          <p className="text-muted mt-2 text-sm">Create a client to attach to projects.</p>
          <button type="button" className="btn btn-primary mt-6" onClick={() => setOpen(true)}>
            Create client
          </button>
        </div>
      ) : (
        <ul className="space-y-4">
          {clients.map((client) => (
            <li
              key={client.id}
              className="rounded-xl border border-line bg-paper-raised p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-xl break-words">{client.name}</h2>
                  {client.website ? (
                    <a
                      href={client.website.startsWith("http") ? client.website : `https://${client.website}`}
                      className="text-sm text-accent hover:underline"
                      target="_blank"
                      rel="noreferrer"
                    >
                      {client.website}
                    </a>
                  ) : null}
                  {client.notes ? (
                    <p className="text-sm text-muted mt-1">{client.notes}</p>
                  ) : null}
                  <p className="text-xs text-muted mt-2">
                    {client.projectCount} project{client.projectCount === 1 ? "" : "s"} ·{" "}
                    {client.contactCount} contact{client.contactCount === 1 ? "" : "s"} · Updated{" "}
                    {formatDate(client.updatedAt)}
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    className="btn btn-secondary w-full sm:w-auto"
                    onClick={() => setContactOpen(client.id)}
                  >
                    <IconUsers className="h-4 w-4" />
                    Contact
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost text-danger w-full sm:w-auto"
                    onClick={() => deleteClient(client.id, client.name)}
                  >
                    <IconTrash className="h-4 w-4" />
                    Delete
                  </button>
                </div>
              </div>
              {client.contacts.length > 0 && (
                <ul className="border-t border-line pt-3 space-y-1 text-sm">
                  {client.contacts.map((ct) => (
                    <li key={ct.id} className="flex flex-wrap gap-x-3 gap-y-1 text-muted">
                      <span className="text-ink font-medium">{ct.name}</span>
                      {ct.role && <span>{ct.role}</span>}
                      {ct.email && <span>{ct.email}</span>}
                      {ct.phone && <span>{ct.phone}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      <Modal open={open} title="New client" onClose={() => setOpen(false)}>
        <form onSubmit={createClient} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Name</span>
            <input
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Website</span>
            <input
              className="field"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="optional"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Notes</span>
            <textarea
              className="field min-h-[80px] resize-y"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <ButtonBusy label="Creating…" /> : "Create"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!contactOpen}
        title="Add contact"
        onClose={() => {
          setContactOpen(null);
        }}
      >
        <form onSubmit={createContact} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Name</span>
            <input
              className="field"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              required
              autoFocus
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Role</span>
            <input
              className="field"
              value={contactRole}
              onChange={(e) => setContactRole(e.target.value)}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Email</span>
            <input
              className="field"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Phone</span>
            <input
              className="field"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
            />
          </label>
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setContactOpen(null)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <ButtonBusy label="Saving…" /> : "Add contact"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
