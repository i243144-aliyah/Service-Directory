import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

const VALID_TYPES = ["text", "phone", "url", "number", "boolean", "enum"];
const VALID_SCOPES = ["service", "branch"];

// Public: list attribute definitions (needed to render service/branch pages)
export async function GET() {
  const attributes = await prisma.attributeDefinition.findMany({
    orderBy: { displayOrder: "asc" },
    include: { categoryScopes: true },
  });
  return NextResponse.json(attributes);
}

// Admin only: define a brand-new attribute (this is the "add attribute after
// deployment" requirement - no code change needed, just a form submission).
// scope = "service" -> one value per service (e.g. Website).
// scope = "branch"  -> one value per branch (e.g. a branch's own phone).
export async function POST(request) {
  const admin = requireAdmin(request);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const { key, label, dataType, scope, isRequired, displayOrder, enumOptions, categoryIds } = body;

  if (!key || !label) {
    return NextResponse.json({ error: "Key and label are required." }, { status: 400 });
  }
  if (!VALID_TYPES.includes(dataType)) {
    return NextResponse.json({ error: `dataType must be one of: ${VALID_TYPES.join(", ")}` }, { status: 400 });
  }
  const resolvedScope = VALID_SCOPES.includes(scope) ? scope : "service";
  if (!/^[a-z0-9_]+$/.test(key)) {
    return NextResponse.json({ error: "Key must be lowercase letters, numbers, underscores only." }, { status: 400 });
  }

  try {
    const attribute = await prisma.attributeDefinition.create({
      data: {
        key,
        label,
        dataType,
        scope: resolvedScope,
        enumOptions: dataType === "enum" ? (enumOptions || "") : null,
        isRequired: !!isRequired,
        displayOrder: Number(displayOrder) || 0,
        categoryScopes: categoryIds && categoryIds.length
          ? { create: categoryIds.map((categoryId) => ({ categoryId })) }
          : undefined,
      },
    });
    return NextResponse.json(attribute, { status: 201 });
  } catch (e) {
    if (e.code === "P2002") {
      return NextResponse.json({ error: "An attribute with this key already exists." }, { status: 409 });
    }
    return NextResponse.json({ error: "Failed to create attribute." }, { status: 500 });
  }
}
