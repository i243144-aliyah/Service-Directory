import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, validateAttributeValue } from "@/lib/auth";

// Public: list active branches for a service (used to render the map).
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const serviceId = searchParams.get("serviceId");
  const includeInactive = searchParams.get("includeInactive") === "true";
  const admin = includeInactive ? requireAdmin(request) : null;

  if (!serviceId) {
    return NextResponse.json({ error: "serviceId query param is required." }, { status: 400 });
  }

  const branches = await prisma.branch.findMany({
    where: {
      serviceId,
      ...(includeInactive && admin ? {} : { isActive: true }),
    },
    include: { attributeValues: { include: { attribute: true } } },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(branches);
}

// Admin only: create a branch (with its branch-scoped attribute values).
export async function POST(request) {
  const admin = requireAdmin(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { serviceId, name, city, address, latitude, longitude, isActive, attributeValues } = body;

  if (!serviceId) return NextResponse.json({ error: "serviceId is required." }, { status: 400 });
  if (!name || !name.trim()) return NextResponse.json({ error: "Branch name is required." }, { status: 400 });
  if (!city || !city.trim()) return NextResponse.json({ error: "City is required." }, { status: 400 });
  if (latitude === undefined || longitude === undefined || latitude === null || longitude === null) {
    return NextResponse.json({ error: "Place the branch on the map (latitude/longitude missing)." }, { status: 400 });
  }
  const lat = Number(latitude), lng = Number(longitude);
  if (Number.isNaN(lat) || lat < -90 || lat > 90) return NextResponse.json({ error: "Invalid latitude." }, { status: 400 });
  if (Number.isNaN(lng) || lng < -180 || lng > 180) return NextResponse.json({ error: "Invalid longitude." }, { status: 400 });

  const definitions = await prisma.attributeDefinition.findMany({
    where: { id: { in: (attributeValues || []).map((v) => v.attributeId) } },
  });
  const defById = Object.fromEntries(definitions.map((d) => [d.id, d]));

  for (const av of attributeValues || []) {
    const def = defById[av.attributeId];
    if (!def) continue;
    if (def.isRequired && !av.value) {
      return NextResponse.json({ error: `"${def.label}" is required.` }, { status: 400 });
    }
    const err = validateAttributeValue(def.dataType, av.value);
    if (err) return NextResponse.json({ error: `"${def.label}": ${err}` }, { status: 400 });
  }

  const branch = await prisma.branch.create({
    data: {
      serviceId, name: name.trim(), city: city.trim(), address: address || null,
      latitude: lat, longitude: lng, isActive: isActive !== false,
      attributeValues: {
        create: (attributeValues || [])
          .filter((av) => defById[av.attributeId]?.scope === "branch" && av.value !== "" && av.value != null)
          .map((av) => ({ attributeId: av.attributeId, value: String(av.value) })),
      },
    },
    include: { attributeValues: true },
  });
  return NextResponse.json(branch, { status: 201 });
}
