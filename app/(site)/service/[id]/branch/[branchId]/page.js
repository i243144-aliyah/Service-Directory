import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";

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

export default async function BranchDetailPage({ params }) {
  const branch = await prisma.branch.findUnique({
    where: { id: params.branchId },
    include: {
      attributeValues: { include: { attribute: true }, orderBy: { attribute: { displayOrder: "asc" } } },
      service: {
        include: {
          category: true,
          attributeValues: { include: { attribute: true }, orderBy: { attribute: { displayOrder: "asc" } } },
        },
      },
    },
  });

  if (!branch || !branch.isActive || !branch.service.isActive || branch.serviceId !== params.id) notFound();

  return (
    <div className="max-w-xl">
      <a href={`/service/${branch.serviceId}`} className="text-xs font-mono text-ink/50 hover:text-ink">
        ← back to {branch.service.name} branches
      </a>
      <p className="font-mono text-xs uppercase tracking-widest text-signal mt-4">
        {branch.service.category.name} · {branch.service.name}
      </p>
      <h1 className="text-3xl font-semibold mt-1">{branch.name}</h1>
      <p className="text-sm text-ink/60 mt-1">{branch.city}{branch.address ? ` · ${branch.address}` : ""}</p>

      <div className="card-index mt-6 p-6 space-y-4">
        {branch.attributeValues.length === 0 && branch.service.attributeValues.length === 0 ? (
          <p className="text-sm text-ink/50">No details added yet.</p>
        ) : (
          <>
            {branch.attributeValues.map((av) => (
              <div key={av.id}>
                <p className="font-mono text-[11px] uppercase tracking-wide text-ink/50">{av.attribute.label}</p>
                <div className="mt-1">{renderValue(av.attribute, av.value)}</div>
              </div>
            ))}
            {branch.service.attributeValues.length > 0 && (
              <div className="pt-4 border-t border-line">
                <p className="text-xs text-ink/40 mb-3">General {branch.service.name} details</p>
                <div className="space-y-4">
                  {branch.service.attributeValues.map((av) => (
                    <div key={av.id}>
                      <p className="font-mono text-[11px] uppercase tracking-wide text-ink/50">{av.attribute.label}</p>
                      <div className="mt-1">{renderValue(av.attribute, av.value)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
