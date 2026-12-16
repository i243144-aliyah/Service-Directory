import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

function contactHref(label, value) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return null;
  if (label === "WhatsApp") return `https://wa.me/${digits}`;
  const leadingPlus = value.trim().startsWith("+") ? "+" : "";
  return `tel:${leadingPlus}${digits}`;
}

function ContactSection({ title, contacts }) {
  const availableContacts = contacts.filter(([, value]) => value != null && value.trim() !== "");
  if (availableContacts.length === 0) return null;

  return (
    <section className="card-index mt-6 p-6 space-y-4" aria-label={title}>
      <h2 className="font-mono text-[11px] uppercase tracking-wide text-ink/50">{title}</h2>
      {availableContacts.map(([label, value]) => {
        const href = contactHref(label, value);
        return (
          <div key={label}>
            <p className="font-mono text-[11px] uppercase tracking-wide text-ink/50">{label}</p>
            <div className="mt-1">
              {href ? (
                <a
                  href={href}
                  {...(label === "WhatsApp" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="text-signal font-mono text-lg underline break-all"
                >
                  {value}
                </a>
              ) : (
                <span className="text-signal font-mono text-lg">{value}</span>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}

export default async function BranchDetailPage({ params }) {
  const branch = await prisma.branch.findUnique({
    where: { id: params.branchId },
    select: {
      id: true,
      serviceId: true,
      name: true,
      city: true,
      address: true,
      cell: true,
      ptcl: true,
      whatsapp: true,
      isActive: true,
      service: {
        select: {
          id: true,
          name: true,
          isActive: true,
          cell: true,
          ptcl: true,
          whatsapp: true,
          category: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!branch || !branch.isActive || !branch.service.isActive || branch.serviceId !== params.id) notFound();

  const branchContacts = [
    ["Cell", branch.cell],
    ["PTCL", branch.ptcl],
    ["WhatsApp", branch.whatsapp],
  ];
  const serviceContacts = [
    ["Cell", branch.service.cell],
    ["PTCL", branch.service.ptcl],
    ["WhatsApp", branch.service.whatsapp],
  ];

  return (
    <div className="max-w-xl">
      <a href={`/service/${branch.serviceId}`} className="text-xs font-mono text-ink/50 hover:text-ink">
        ← back to {branch.service.name} branches
      </a>
      <p className="font-mono text-xs uppercase tracking-widest text-signal mt-4">
        {branch.service.category && <>{branch.service.category.name} · </>}{branch.service.name}
      </p>
      <h1 className="text-3xl font-semibold mt-1">{branch.name}</h1>
      <p className="text-sm text-ink/60 mt-1">{branch.city}{branch.address ? ` · ${branch.address}` : ""}</p>

      <ContactSection title="Contact" contacts={branchContacts} />
      <ContactSection title="Service contacts" contacts={serviceContacts} />
    </div>
  );
}
