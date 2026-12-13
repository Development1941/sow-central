import { prisma } from "@/lib/prisma";
import { ClientsPage } from "@/components/ClientsPage";
import { ensureFixedClients } from "@/lib/clients";
import { CLIENT_OPTIONS } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ClientsRoute() {
  await ensureFixedClients();

  const clients = await prisma.client.findMany({
    where: { name: { in: [...CLIENT_OPTIONS] } },
    orderBy: { name: "asc" },
    include: {
      _count: { select: { projects: true, contacts: true } },
      contacts: { orderBy: { name: "asc" }, take: 5 },
    },
  });

  return (
    <ClientsPage
      clients={clients.map((c) => ({
        id: c.id,
        name: c.name,
        website: c.website,
        notes: c.notes,
        projectCount: c._count.projects,
        contactCount: c._count.contacts,
        contacts: c.contacts.map((ct) => ({
          id: ct.id,
          name: ct.name,
          email: ct.email,
          phone: ct.phone,
          role: ct.role,
        })),
        updatedAt: c.updatedAt.toISOString(),
      }))}
    />
  );
}
