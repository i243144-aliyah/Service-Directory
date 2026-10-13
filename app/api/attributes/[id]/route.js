import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function PATCH(request, { params }) {
  const admin = requireAdmin(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const data = {};
  if (body.label !== undefined) data.label = body.label;
  if (body.isRequired !== undefined) data.isRequired = !!body.isRequired;
  if (body.displayOrder !== undefined) data.displayOrder = Number(body.displayOrder);
  if (body.enumOptions !== undefined) data.enumOptions = body.enumOptions;
  // Note: dataType and key are intentionally NOT editable after creation -
  // changing them would silently invalidate existing stored values.

  const attribute = await prisma.attributeDefinition.update({ where: { id: params.id }, data });
  return NextResponse.json(attribute);
}

export async function DELETE(request, { params }) {
  const admin = requireAdmin(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await prisma.attributeDefinition.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
