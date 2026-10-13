import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, validateAttributeValue } from "@/lib/auth";

// Public: full branch detail, including its own attribute values PLUS the
// parent service's service-scoped attribute values (inherited, e.g. Website).
export async function GET(request, { params }) {
  const branch = await prisma.branch.findUnique({
    where: { id: params.id },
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
  if (!branch || !branch.isActive || !branch.service.isActive) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(branch);
}

export async function PATCH(request, { params }) {
  const admin = requireAdmin(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { name, city, address, latitude, longitude, isActive, attributeValues } = body;

  const data = {};
  if (name !== undefined) data.name = name.trim();
  if (city !== undefined) data.city = city.trim();
  if (address !== undefined) data.address = address || null;
  if (isActive !== undefined) data.isActive = !!isActive;
  if (latitude !== undefined) {
    const lat = Number(latitude);
    if (Number.isNaN(lat) || lat < -90 || lat > 90) return NextResponse.json({ error: "Invalid latitude." }, { status: 400 });
    data.latitude = lat;
  }
  if (longitude !== undefined) {
    const lng = Number(longitude);
    if (Number.isNaN(lng) || lng < -180 || lng > 180) return NextResponse.json({ error: "Invalid longitude." }, { status: 400 });
    data.longitude = lng;
  }

  if (attributeValues) {
    const definitions = await prisma.attributeDefinition.findMany({
      where: { id: { in: attributeValues.map((v) => v.attributeId) } },
    });
    const defById = Object.fromEntries(definitions.map((d) => [d.id, d]));
    for (const av of attributeValues) {
      const def = defById[av.attributeId];
      if (!def) continue;
      if (def.isRequired && !av.value) {
        return NextResponse.json({ error: `"${def.label}" is required.` }, { status: 400 });
      }
      const err = validateAttributeValue(def.dataType, av.value);
      if (err) return NextResponse.json({ error: `"${def.label}": ${err}` }, { status: 400 });
    }
  }

  await prisma.branch.update({ where: { id: params.id }, data });

  if (attributeValues) {
    for (const av of attributeValues) {
      if (av.value === "" || av.value === undefined || av.value === null) {
        await prisma.serviceAttributeValue.deleteMany({ where: { branchId: params.id, attributeId: av.attributeId } });
      } else {
        await prisma.serviceAttributeValue.upsert({
          where: { branchId_attributeId: { branchId: params.id, attributeId: av.attributeId } },
          update: { value: String(av.value) },
          create: { branchId: params.id, attributeId: av.attributeId, value: String(av.value) },
        });
      }
    }
  }

  const updated = await prisma.branch.findUnique({
    where: { id: params.id },
    include: { attributeValues: { include: { attribute: true } } },
  });
  return NextResponse.json(updated);
}

export async function DELETE(request, { params }) {
  const admin = requireAdmin(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await prisma.branch.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
