import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { validateBranchInput } from "@/lib/contactValidation";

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
      ...(includeInactive && admin ? {} : { isActive: true, service: { isActive: true } }),
    },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(branches);
}

export async function POST(request) {
  const admin = requireAdmin(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { errors, data } = await validateBranchInput(body);
  if (Object.keys(errors).length) return NextResponse.json({ errors }, { status: 400 });

  const branch = await prisma.branch.create({ data });
  return NextResponse.json(branch, { status: 201 });
}
