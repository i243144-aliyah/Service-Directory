import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const COOKIE_NAME = "admin_session";

export function signAdminToken(admin) {
  return jwt.sign({ sub: admin.id, email: admin.email }, SECRET, {
    expiresIn: "7d",
  });
}

export function verifyAdminToken(token) {
  try {
    return jwt.verify(token, SECRET);
  } catch {
    return null;
  }
}

export const SESSION_COOKIE = COOKIE_NAME;

// Call at the top of any protected API route: const admin = requireAdmin(request);
// Returns the decoded token payload, or null if not authenticated.
export function requireAdmin(request) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

// Basic validation per attribute data type - used both client and server side.
export function validateAttributeValue(dataType, rawValue) {
  const value = (rawValue ?? "").toString().trim();
  switch (dataType) {
    case "phone":
      return /^[0-9+\-\s()]{3,20}$/.test(value) ? null : "Enter a valid phone/helpline number.";
    case "url":
      try {
        if (!value) return null;
        new URL(value);
        return null;
      } catch {
        return "Enter a valid URL, including https://";
      }
    case "number":
      return value === "" || !isNaN(Number(value)) ? null : "Enter a valid number.";
    case "boolean":
      return ["true", "false", ""].includes(value) ? null : "Value must be true or false.";
    default:
      return null; // text / enum - no extra validation beyond required check
  }
}
