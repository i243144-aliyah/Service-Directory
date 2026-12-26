import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }) {
  const user = await getCurrentUser();
  const categoryId = searchParams?.category || "";
  const q = searchParams?.q || "";
  const searchTerm = q.trim();
  const hasSearch = searchTerm.length > 0;

  const services = hasSearch ? await prisma.service.findMany({
    where: {
      isActive: true,
      ...(categoryId ? { categoryId } : {}),
      name: { contains: searchTerm, mode: "insensitive" },
    },
    select: {
      id: true,
      name: true,
      isActive: true,
      cell: true,
      ptcl: true,
      whatsapp: true,
      websiteUrl: true,
      category: { select: { id: true, name: true } },
      branches: { where: { isActive: true }, select: { id: true } },
    },
    orderBy: { name: "asc" },
  }) : [];

  return (
    <div>
      <div className="mb-8">
        <p className="font-mono text-xs uppercase tracking-widest text-signal mb-2">
          {hasSearch ? `Directory — ${services.length} listed` : "Directory"}
        </p>
        <h1 className="text-3xl font-semibold">Find a service and its helpline</h1>
      </div>

      <form className="flex flex-wrap gap-3 mb-8 w-full sm:w-3/4" method="get">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="Search by name…"
          className="border border-line bg-white px-3 py-2 text-sm flex-1 min-w-[200px]"
        />
        <button type="submit" className="bg-ink text-paper px-4 py-2 text-sm">Search</button>
      </form>
      {!user && <p className="mb-6 text-sm text-ink/60">Log in to keep your own private directory. <a href="/login" className="underline">Log in</a></p>}

      {!hasSearch ? (
        <p role="status" className="text-sm text-ink/60">Search for a service or app to see available information.</p>
      ) : services.length === 0 ? (
        <p role="status" className="text-sm text-ink/60">Sorry, we don’t have information for that service yet.</p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {services.map((s) => (
            <article key={s.id} className="card-index p-4 hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between gap-3">
                <a href={`/service/${s.id}`} className="min-w-0 flex-1">
                  <h2 className="text-lg font-semibold">{s.name}</h2>
                </a>
                {s.category && <p className="shrink-0 text-right font-mono text-[11px] uppercase tracking-wide text-ink/50">{s.category.name}</p>}
              </div>
              <div className="flex items-center justify-between gap-2 mt-1">
                {s.branches.length > 0 && (
                  <span className="font-mono text-[11px] text-signal">
                    {s.branches.length} location{s.branches.length === 1 ? "" : "s"}
                  </span>
                )}
                {s.websiteUrl && s.isActive && (
                  <a href={s.websiteUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs font-mono text-signal underline">Visit site</a>
                )}
              </div>
              <div className="mt-3 space-y-1">
                {[
                  ["Cell", s.cell],
                  ["PTCL", s.ptcl],
                  ["WhatsApp", s.whatsapp],
                ].filter(([, value]) => value != null && value.trim() !== "").map(([label, value]) => (
                  <p key={label} className="text-sm text-ink/70">
                    <span className="text-ink/50">{label}: </span>
                    {value}
                  </p>
                ))}
              </div>
              <a href={`/service/${s.id}`} className="mt-3 inline-block text-xs font-mono text-ink/60 underline" aria-label={`View ${s.name} details`}>
                View service
              </a>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
