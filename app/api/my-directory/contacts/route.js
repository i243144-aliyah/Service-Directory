import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { validateUserContact } from "@/lib/contactValidation";

export async function GET(request) {
  const user = await requireUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const contacts = await prisma.userContact.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  return NextResponse.json(contacts);
}

export async function POST(request) {
  const user = await requireUser(request);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { errors, data } = validateUserContact(await request.json());
  if (Object.keys(errors).length) return NextResponse.json({ errors }, { status: 400 });

  try {
    const result = await prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${user.id} AND "isActive" = true FOR UPDATE`;
      if (!locked.length) return { status: 401 };
      const count = await tx.userContact.count({ where: { userId: user.id } });
      if (count >= 200) return { status: 409, error: "You can save up to 200 contacts." };
      const contact = await tx.userContact.create({ data: { userId: user.id, ...data } });
      return { status: 201, contact };
    });
    if (result.status !== 201) return NextResponse.json({ error: result.error || "Unauthorized" }, { status: result.status });
    return NextResponse.json(result.contact, { status: 201 });
  } catch (error) {
    if (error.code === "P2002") return NextResponse.json({ error: "This contact already exists." }, { status: 409 });
    throw error;
  }
}
