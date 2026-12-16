import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import BranchMapClientOnly from "@/components/BranchMapClientOnly";

export const dynamic = "force-dynamic";

function contactHref(label, value) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return null;
  if (label === "WhatsApp") return `https://wa.me/${digits}`;
  const leadingPlus = value.trim().startsWith("+") ? "+" : "";
  return `tel:${leadingPlus}${digits}`;
}

function ContactSection({ title = "Contact", service }) {
  const contacts = [
    ["Cell", service.cell],
    ["PTCL", service.ptcl],
    ["WhatsApp", service.whatsapp],
  ].filter(([, value]) => value != null && value.trim() !== "");

  if (contacts.length === 0) return null;

  return (
    <section className="card-index mt-6 p-6 space-y-4" aria-labelledby="contact-heading">
      <h2 id="contact-heading" className="font-mono text-[11px] uppercase tracking-wide text-ink/50">{title}</h2>
      {contacts.map(([label, value]) => {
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

export default async function ServiceDetailPage({ params }) {
  const service = await prisma.service.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      name: true,
      cell: true,
      ptcl: true,
      whatsapp: true,
      isActive: true,
      category: { select: { id: true, name: true } },
      branches: {
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, serviceId: true, name: true, city: true, latitude: true, longitude: true },
      },
    },
  });

  if (!service || !service.isActive) notFound();

  const hasBranches = service.branches.length > 0;

  return (
    <div className={hasBranches ? "max-w-3xl" : "max-w-xl"}>
      <a href="/" className="text-xs font-mono text-ink/50 hover:text-ink">← back to directory</a>
      {service.category && (
        <p className="font-mono text-xs uppercase tracking-widest text-signal mt-4">{service.category.name}</p>
      )}
      <h1 className="text-3xl font-semibold mt-1">{service.name}</h1>

      <ContactSection service={service} />

      {hasBranches && (
        <div className="mt-6">
          <p className="font-mono text-[11px] uppercase tracking-wide text-ink/50 mb-2">
            {service.branches.length} branch location{service.branches.length === 1 ? "" : "s"} — click a pin for details
          </p>
          <BranchMapClientOnly branches={service.branches} />
        </div>
      )}
    </div>
  );
}
