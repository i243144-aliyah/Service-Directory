import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { validateServiceInput } from "@/lib/contactValidation";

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
      category: { select: { id: true, name: true } },
      branches: { where: { isActive: true }, select: { id: true } },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(services);
}

export async function POST(request) {
  const admin = requireAdmin(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { errors, data } = await validateServiceInput(body);
  if (Object.keys(errors).length) return NextResponse.json({ errors }, { status: 400 });

  const service = await prisma.service.create({
    data: {
      name: data.name,
      cell: data.cell,
      ptcl: data.ptcl,
      whatsapp: data.whatsapp,
      categoryId: data.categoryId,
      websiteUrl: data.websiteUrl,
      isActive: data.isActive,
    },
    include: {
      category: { select: { id: true, name: true } },
      branches: { where: { isActive: true }, select: { id: true } },
    },
  });

  return NextResponse.json(service, { status: 201 });
}
