import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
export async function DELETE(request, { params }) {
  const user = await requireUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const result = await prisma.userContact.deleteMany({ where: { id: params.id, userId: user.id } });
  return result.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Contact not found." }, { status: 404 });
}
