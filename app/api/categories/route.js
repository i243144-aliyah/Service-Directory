import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Public: list categories (used by both public site and admin)
export async function GET() {
  const categories = await prisma.category.findMany({
    orderBy: { displayOrder: "asc" },
  });
  return NextResponse.json(categories);
}

// Admin only: create category
export async function POST(request) {
  const admin = requireAdmin(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  if (!body.name || !body.name.trim()) {
    return NextResponse.json({ error: "Name is required." }, { status: 400 });
  }

  try {
    const category = await prisma.category.create({
      data: { name: body.name.trim(), displayOrder: Number(body.displayOrder) || 0 },
    });
    return NextResponse.json(category, { status: 201 });
  } catch (e) {
    if (e.code === "P2002") {
      return NextResponse.json({ error: "A category with this name already exists." }, { status: 409 });
    }
    return NextResponse.json({ error: "Failed to create category." }, { status: 500 });
  }
}
