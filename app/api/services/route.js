import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, validateAttributeValue } from "@/lib/auth";

// Public: list active services, optionally filtered by category or search term.
// Includes an active branch count so the client knows whether a service
// should route to a map (has branches) or a flat detail page (doesn't).
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const categoryId = searchParams.get("categoryId");
  const q = searchParams.get("q");
  const includeInactive = searchParams.get("includeInactive") === "true";

  const admin = includeInactive ? requireAdmin(request) : null;

  const services = await prisma.service.findMany({
    where: {
      ...(includeInactive && admin ? {} : { isActive: true }),
      ...(categoryId ? { categoryId } : {}),
      ...(q ? { name: { contains: q } } : {}),
    },
    include: {
      category: true,
      attributeValues: { include: { attribute: true } },
      branches: { where: { isActive: true }, select: { id: true } },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(services);
}

// Admin only: create a service with its SERVICE-scoped attribute values.
// Branch-scoped attribute values are set separately via /api/branches.
export async function POST(request) {
  const admin = requireAdmin(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { name, categoryId, logoUrl, isActive, attributeValues } = body;
  // attributeValues: [{ attributeId, value }]

  if (!name || !name.trim()) {
    return NextResponse.json({ error: "Service name is required." }, { status: 400 });
  }
  if (!categoryId) {
    return NextResponse.json({ error: "Category is required." }, { status: 400 });
  }

  const definitions = await prisma.attributeDefinition.findMany({
    where: { id: { in: (attributeValues || []).map((v) => v.attributeId) } },
  });
  const defById = Object.fromEntries(definitions.map((d) => [d.id, d]));

  for (const av of attributeValues || []) {
    const def = defById[av.attributeId];
    if (!def || def.scope !== "service") continue; // ignore branch-scoped/unknown here
    if (def.isRequired && !av.value) {
      return NextResponse.json({ error: `"${def.label}" is required.` }, { status: 400 });
    }
    const err = validateAttributeValue(def.dataType, av.value);
    if (err) return NextResponse.json({ error: `"${def.label}": ${err}` }, { status: 400 });
  }

  const service = await prisma.service.create({
    data: {
      name: name.trim(),
      categoryId,
      logoUrl: logoUrl || null,
      isActive: isActive !== false,
      attributeValues: {
        create: (attributeValues || [])
          .filter((av) => defById[av.attributeId]?.scope === "service" && av.value !== "" && av.value != null)
          .map((av) => ({ attributeId: av.attributeId, value: String(av.value) })),
      },
    },
    include: { attributeValues: true },
  });

  return NextResponse.json(service, { status: 201 });
}
