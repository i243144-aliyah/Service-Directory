import { prisma } from "@/lib/prisma";

export function normalizeContact(raw) {
  if (raw === undefined || raw === null) return null;
  const value = String(raw).trim().replace(/\s+/g, " ");
  return value || null;
}

export function validateContact(label, raw, { min, max }) {
  const value = normalizeContact(raw);
  if (value === null) return { ok: true, value: null, error: null };

  const digitsAndPlus = value.replace(/[\s().-]/g, "");
  const digits = digitsAndPlus.startsWith("+") ? digitsAndPlus.slice(1) : digitsAndPlus;
  if (!/^\+?\d+$/.test(digitsAndPlus) || digits.length < min || digits.length > max) {
    return { ok: false, value, error: `${label} must contain ${min} to ${max} digits` };
  }

  return { ok: true, value, error: null };
}

const CONTACT_FIELDS = [
  { field: "cell", label: "Cell", min: 3, max: 15 },
  { field: "ptcl", label: "PTCL", min: 3, max: 15 },
  { field: "whatsapp", label: "WhatsApp", min: 10, max: 15 },
];

export function validateUserContact(body) {
  const input = body && typeof body === "object" && !Array.isArray(body) ? body : {};
  const rawNumber = typeof input.number === "string" ? input.number.trim() : "";
  const number = rawNumber.replace(/[\s().-]/g, "");
  const description = typeof input.description === "string" ? input.description.trim() : "";
  const errors = {};
  if (!/^\+?\d{3,15}$/.test(number)) errors.number = "Enter a number with 3 to 15 digits; an optional leading + is allowed.";
  if (input.type !== "CELL" && input.type !== "PTCL") errors.type = "Choose Cell no or PTCL.";
  if (description.length > 200) errors.description = "Description must be 200 characters or fewer.";
  return { errors, data: { type: input.type, number, description: description || null } };
}

function validateContacts(body, errors) {
  const contacts = {};
  for (const { field, label, min, max } of CONTACT_FIELDS) {
    const result = validateContact(label, body[field], { min, max });
    contacts[field] = result.value;
    if (!result.ok) errors[field] = result.error;
  }
  return contacts;
}

function validateName(body, field, errors) {
  const value = typeof body[field] === "string" ? body[field].trim() : "";
  if (!value) errors[field] = `${field === "name" ? "Name" : field} is required.`;
  else if (value.length > 120) errors[field] = `${field === "name" ? "Name" : field} must be 120 characters or fewer.`;
  return value;
}

export async function validateServiceInput(body) {
  const input = body && typeof body === "object" && !Array.isArray(body) ? body : {};
  const errors = {};
  const name = validateName(input, "name", errors);
  const contacts = validateContacts(input, errors);

  if (!CONTACT_FIELDS.some(({ field }) => contacts[field] !== null)) {
    errors.cell = "At least one of Cell, PTCL, or WhatsApp is required.";
  }

  let categoryId = input.categoryId;
  if (categoryId === undefined || categoryId === "") categoryId = null;
  if (categoryId !== null) {
    if (typeof categoryId !== "string" || !(await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } }))) {
      errors.categoryId = "Category does not exist.";
    }
  }

  let websiteUrl = input.websiteUrl;
  if (websiteUrl === undefined || websiteUrl === null || (typeof websiteUrl === "string" && websiteUrl.trim() === "")) {
    websiteUrl = null;
  } else if (typeof websiteUrl !== "string") {
    errors.websiteUrl = "Website URL must be a valid http(s) URL.";
  } else {
    websiteUrl = websiteUrl.trim();
    try {
      const url = new URL(websiteUrl);
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error("Invalid protocol");
    } catch {
      errors.websiteUrl = "Website URL must be a valid http(s) URL.";
    }
  }

  if (input.isActive !== undefined && typeof input.isActive !== "boolean") {
    errors.isActive = "isActive must be a boolean.";
  }

  return {
    errors,
    data: {
      name,
      ...contacts,
      categoryId,
      websiteUrl,
      isActive: input.isActive === undefined ? true : input.isActive,
    },
  };
}

export async function validateBranchInput(body) {
  const input = body && typeof body === "object" && !Array.isArray(body) ? body : {};
  const errors = {};
  const name = validateName(input, "name", errors);
  const city = typeof input.city === "string" ? input.city.trim() : "";
  if (!city) errors.city = "City is required.";
  else if (city.length > 120) errors.city = "City must be 120 characters or fewer.";

  const contacts = validateContacts(input, errors);
  const serviceId = input.serviceId;
  if (typeof serviceId !== "string" || !(await prisma.service.findUnique({ where: { id: serviceId }, select: { id: true } }))) {
    errors.serviceId = "Service does not exist.";
  }

  const coordinates = {};
  for (const [field, min, max] of [["latitude", -90, 90], ["longitude", -180, 180]]) {
    const raw = input[field];
    const value = typeof raw === "number" || (typeof raw === "string" && raw.trim() !== "") ? Number(raw) : NaN;
    if (!Number.isFinite(value) || value < min || value > max) {
      errors[field] = `Invalid ${field}.`;
    } else {
      coordinates[field] = value;
    }
  }

  const address = input.address;
  let normalizedAddress = null;
  if (address !== undefined && address !== null && address !== "") {
    if (typeof address !== "string") errors.address = "Address must be text.";
    else normalizedAddress = address.trim() || null;
  }

  if (input.isActive !== undefined && typeof input.isActive !== "boolean") {
    errors.isActive = "isActive must be a boolean.";
  }

  return {
    errors,
    data: {
      serviceId,
      name,
      city,
      address: normalizedAddress,
      ...coordinates,
      ...contacts,
      isActive: input.isActive === undefined ? true : input.isActive,
    },
  };
}
