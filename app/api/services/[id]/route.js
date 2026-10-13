import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, validateAttributeValue } from "@/lib/auth";

export async function GET(request, { params }) {
  const service = await prisma.service.findUnique({
    where: { id: params.id },
    include: {
      category: true,
      attributeValues: { include: { attribute: true }, orderBy: { attribute: { displayOrder: "asc" } } },
      branches: { where: { isActive: true }, orderBy: { name: "asc" } },
    },
  });
  if (!service) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(service);
}

export async function PATCH(request, { params }) {
  const admin = requireAdmin(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { name, categoryId, logoUrl, isActive, attributeValues } = body;

  let defById = {};
  if (attributeValues) {
    const definitions = await prisma.attributeDefinition.findMany({
      where: { id: { in: attributeValues.map((v) => v.attributeId) } },
    });
    defById = Object.fromEntries(definitions.map((d) => [d.id, d]));
    for (const av of attributeValues) {
      const def = defById[av.attributeId];
      if (!def || def.scope !== "service") continue; // ignore branch-scoped/unknown here
      if (def.isRequired && !av.value) {
        return NextResponse.json({ error: `"${def.label}" is required.` }, { status: 400 });
      }
      const err = validateAttributeValue(def.dataType, av.value);
      if (err) return NextResponse.json({ error: `"${def.label}": ${err}` }, { status: 400 });
    }
  }

  const data = {};
  if (name !== undefined) data.name = name.trim();
  if (categoryId !== undefined) data.categoryId = categoryId;
  if (logoUrl !== undefined) data.logoUrl = logoUrl;
  if (isActive !== undefined) data.isActive = !!isActive;

  await prisma.service.update({ where: { id: params.id }, data });

  if (attributeValues) {
    for (const av of attributeValues) {
      if (defById[av.attributeId]?.scope !== "service") continue; // only touch service-scoped values here
      if (av.value === "" || av.value === undefined || av.value === null) {
        await prisma.serviceAttributeValue.deleteMany({
          where: { serviceId: params.id, attributeId: av.attributeId },
        });
      } else {
        await prisma.serviceAttributeValue.upsert({
          where: { serviceId_attributeId: { serviceId: params.id, attributeId: av.attributeId } },
          update: { value: String(av.value) },
          create: { serviceId: params.id, attributeId: av.attributeId, value: String(av.value) },
        });
      }
    }
  }

  const updated = await prisma.service.findUnique({
    where: { id: params.id },
    include: {
      category: true,
      attributeValues: { include: { attribute: true } },
      branches: { where: { isActive: true } },
    },
  });
  return NextResponse.json(updated);
}

export async function DELETE(request, { params }) {
  const admin = requireAdmin(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await prisma.service.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
