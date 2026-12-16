import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET;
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

