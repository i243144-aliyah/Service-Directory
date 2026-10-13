import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const [categoryCount, attributeCount, serviceCount, activeCount] = await Promise.all([
    prisma.category.count(),
    prisma.attributeDefinition.count(),
    prisma.service.count(),
    prisma.service.count({ where: { isActive: true } }),
  ]);

  const cards = [
    { label: "Categories", value: categoryCount, href: "/admin/categories" },
    { label: "Attribute definitions", value: attributeCount, href: "/admin/attributes" },
    { label: "Services (active / total)", value: `${activeCount} / ${serviceCount}`, href: "/admin/services" },
  ];

  return (
    <div>
      <p className="font-mono text-xs uppercase tracking-widest text-signal mb-2">Overview</p>
      <h1 className="text-2xl font-semibold mb-8">Operator dashboard</h1>
      <div className="grid sm:grid-cols-3 gap-4">
        {cards.map((c) => (
          <a key={c.label} href={c.href} className="card-index p-5 block hover:shadow-sm transition-shadow">
            <p className="text-xs font-mono uppercase text-ink/50">{c.label}</p>
            <p className="text-3xl font-semibold mt-2">{c.value}</p>
          </a>
        ))}
      </div>
      <div className="mt-10 text-sm text-ink/60 space-y-1">
        <p>Typical setup order:</p>
        <ol className="list-decimal list-inside space-y-1">
          <li>Create a <a className="underline" href="/admin/categories">category</a> (e.g. "Telecom", "Mobile Wallets").</li>
          <li>Define <a className="underline" href="/admin/attributes">attributes</a> once (e.g. "Helpline Number") — reused across every service.</li>
          <li>Add <a className="underline" href="/admin/services">services</a> and fill in their attribute values.</li>
        </ol>
      </div>
    </div>
  );
}
