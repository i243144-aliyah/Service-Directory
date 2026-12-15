import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }) {
  const categoryId = searchParams?.category || "";
  const q = searchParams?.q || "";
  const searchTerm = q.trim();
  const hasSearch = searchTerm.length > 0;

  const [categories, services] = await Promise.all([
    prisma.category.findMany({ orderBy: { displayOrder: "asc" } }),
    hasSearch ? prisma.service.findMany({
      where: {
        isActive: true,
        ...(categoryId ? { categoryId } : {}),
        name: { contains: searchTerm },
      },
      include: {
        category: true,
        attributeValues: { include: { attribute: true }, orderBy: { attribute: { displayOrder: "asc" } } },
        branches: { where: { isActive: true }, select: { id: true, city: true } },
      },
      orderBy: { name: "asc" },
    }) : Promise.resolve([]),
  ]);

  return (
    <div>
      <div className="mb-8">
        <p className="font-mono text-xs uppercase tracking-widest text-signal mb-2">
          {hasSearch ? `Directory — ${services.length} listed` : "Directory"}
        </p>
        <h1 className="text-3xl font-semibold">Find a service and its helpline</h1>
      </div>

      <form className="flex flex-wrap gap-3 mb-8" method="get">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="Search by name…"
          className="border border-line bg-white px-3 py-2 text-sm flex-1 min-w-[200px]"
        />
        <select name="category" defaultValue={categoryId} className="border border-line bg-white px-3 py-2 text-sm">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <button type="submit" className="bg-ink text-paper px-4 py-2 text-sm">Filter</button>
      </form>

      {!hasSearch ? (
        <p role="status" className="text-sm text-ink/60">Search for a service or app to see available information.</p>
      ) : services.length === 0 ? (
        <p role="status" className="text-sm text-ink/60">Sorry, we don’t have information for that service yet.</p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {services.map((s) => (
            <a key={s.id} href={`/service/${s.id}`} className="card-index p-4 block hover:shadow-sm transition-shadow">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[11px] uppercase tracking-wide text-ink/50">{s.category.name}</p>
                {s.branches.length > 0 && (
                  <span className="font-mono text-[11px] text-signal">
                    {s.branches.length} location{s.branches.length === 1 ? "" : "s"}
                  </span>
                )}
              </div>
              <h2 className="text-lg font-semibold mt-1">{s.name}</h2>
              <div className="mt-3 space-y-1">
                {s.attributeValues.slice(0, 2).map((av) => (
                  <p key={av.id} className="text-sm text-ink/70">
                    <span className="text-ink/50">{av.attribute.label}: </span>
                    {av.value}
                  </p>
                ))}
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
