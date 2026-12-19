import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { validateServiceInput } from "@/lib/contactValidation";

export async function GET(request, { params }) {
  const admin = requireAdmin(request);
  const service = await prisma.service.findUnique({
    where: { id: params.id },
    include: {
      category: { select: { id: true, name: true } },
      branches: { where: { isActive: true }, orderBy: { name: "asc" } },
    },
  });
  if (!service || (!service.isActive && !admin)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(service);
}

export async function PATCH(request, { params }) {
  const admin = requireAdmin(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const input = body && typeof body === "object" && !Array.isArray(body) ? body : {};
  const current = await prisma.service.findUnique({ where: { id: params.id } });
  if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { errors, data } = await validateServiceInput({ ...current, ...input });
  if (Object.keys(errors).length) return NextResponse.json({ errors }, { status: 400 });

  const update = {};
  for (const field of ["name", "cell", "ptcl", "whatsapp", "categoryId", "websiteUrl", "isActive"]) {
    if (Object.prototype.hasOwnProperty.call(input, field)) update[field] = data[field];
  }

  const updated = await prisma.service.update({
    where: { id: params.id },
    data: update,
    include: {
      category: { select: { id: true, name: true } },
      branches: { where: { isActive: true }, orderBy: { name: "asc" } },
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
