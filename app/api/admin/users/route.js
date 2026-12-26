import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET(request) {
  if (!requireAdmin(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true, isActive: true, emailVerifiedAt: true, createdAt: true, passwordHash: true, googleId: true, _count: { select: { contacts: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(users.map((user) => ({
    id: user.id, email: user.email, name: user.name, isActive: user.isActive,
    emailVerified: Boolean(user.emailVerifiedAt), createdAt: user.createdAt,
    signInMethods: [user.passwordHash && "Password", user.googleId && "Google"].filter(Boolean),
    contactCount: user._count.contacts,
  })));
}

export async function PATCH(request) {
  if (!requireAdmin(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id, isActive } = await request.json();
  if (typeof isActive !== "boolean") return NextResponse.json({ error: "isActive must be a boolean." }, { status: 400 });
  const result = await prisma.user.updateMany({ where: { id }, data: { isActive } });
  return result.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "User not found." }, { status: 404 });
}

export async function DELETE(request) {
  if (!requireAdmin(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await request.json();
  const result = await prisma.user.deleteMany({ where: { id } });
  return result.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "User not found." }, { status: 404 });
}
