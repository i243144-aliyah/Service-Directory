import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import BranchMapClientOnly from "@/components/BranchMapClientOnly";

export const dynamic = "force-dynamic";

function renderValue(attribute, value) {
  if (attribute.dataType === "phone") {
    return <a href={`tel:${value}`} className="text-signal font-mono text-lg">{value}</a>;
  }
  if (attribute.dataType === "url") {
    return <a href={value} target="_blank" rel="noopener noreferrer" className="text-signal underline break-all">{value}</a>;
  }
  if (attribute.dataType === "boolean") {
    return <span>{value === "true" ? "Yes" : "No"}</span>;
  }
  return <span>{value}</span>;
}

export default async function ServiceDetailPage({ params }) {
  const service = await prisma.service.findUnique({
    where: { id: params.id },
    include: {
      category: true,
      attributeValues: { include: { attribute: true }, orderBy: { attribute: { displayOrder: "asc" } } },
      branches: { where: { isActive: true }, orderBy: { name: "asc" } },
    },
  });

  if (!service || !service.isActive) notFound();

  const hasBranches = service.branches.length > 0;

  return (
    <div className={hasBranches ? "max-w-3xl" : "max-w-xl"}>
      <a href="/" className="text-xs font-mono text-ink/50 hover:text-ink">← back to directory</a>
      <p className="font-mono text-xs uppercase tracking-widest text-signal mt-4">{service.category.name}</p>
      <h1 className="text-3xl font-semibold mt-1">{service.name}</h1>

      {/* Service-level details (Website, general Helpline, etc.) - always shown */}
      {service.attributeValues.length > 0 && (
        <div className="card-index mt-6 p-6 space-y-4">
          {service.attributeValues.map((av) => (
            <div key={av.id}>
              <p className="font-mono text-[11px] uppercase tracking-wide text-ink/50">{av.attribute.label}</p>
              <div className="mt-1">{renderValue(av.attribute, av.value)}</div>
            </div>
          ))}
        </div>
      )}

      {hasBranches ? (
        <div className="mt-6">
          <p className="font-mono text-[11px] uppercase tracking-wide text-ink/50 mb-2">
            {service.branches.length} branch location{service.branches.length === 1 ? "" : "s"} — click a pin for details
          </p>
          <BranchMapClientOnly branches={service.branches} />
        </div>
      ) : (
        service.attributeValues.length === 0 && <p className="text-sm text-ink/50 mt-6">No details added yet.</p>
      )}
    </div>
  );
}
