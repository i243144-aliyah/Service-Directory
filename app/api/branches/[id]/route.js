import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { validateBranchInput } from "@/lib/contactValidation";

export async function GET(request, { params }) {
  const branch = await prisma.branch.findUnique({
    where: { id: params.id },
    include: {
      service: {
        select: {
          id: true,
          name: true,
          isActive: true,
          cell: true,
          ptcl: true,
          whatsapp: true,
          category: { select: { id: true, name: true } },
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
  const input = body && typeof body === "object" && !Array.isArray(body) ? body : {};
  const current = await prisma.branch.findUnique({ where: { id: params.id } });
  if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { errors, data } = await validateBranchInput({
    ...current,
    ...input,
    serviceId: current.serviceId,
  });
  if (Object.keys(errors).length) return NextResponse.json({ errors }, { status: 400 });

  const update = {};
  for (const field of ["name", "city", "address", "latitude", "longitude", "cell", "ptcl", "whatsapp", "isActive"]) {
    if (Object.prototype.hasOwnProperty.call(input, field)) update[field] = data[field];
  }

  const updated = await prisma.branch.update({ where: { id: params.id }, data: update });
  return NextResponse.json(updated);
}

export async function DELETE(request, { params }) {
  const admin = requireAdmin(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await prisma.branch.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
