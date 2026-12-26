import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

const SECRET = process.env.JWT_SECRET;
const COOKIE_NAME = "admin_session";
export const USER_SESSION_COOKIE = "user_session";

export function signAdminToken(admin) {
  return jwt.sign({ sub: admin.id, email: admin.email, role: "admin" }, SECRET, {
    expiresIn: "7d",
  });
}

export function verifyAdminToken(token) {
  try {
    const payload = jwt.verify(token, SECRET);
    return payload.role === "user" ? null : payload;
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

export function signUserToken(user) {
  return jwt.sign({ sub: user.id, role: "user" }, process.env.USER_JWT_SECRET || SECRET, { expiresIn: "7d" });
}

export function verifyUserToken(token) {
  try {
    const payload = jwt.verify(token, process.env.USER_JWT_SECRET || SECRET);
    return payload.role === "user" && payload.sub ? payload : null;
  } catch { return null; }
}

export async function getCurrentUser() {
  const token = cookies().get(USER_SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = verifyUserToken(token);
  if (!payload) return null;
  const { prisma } = await import("@/lib/prisma");
  const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, email: true, name: true, isActive: true } });
  return user?.isActive ? user : null;
}

export async function requireUser(request) {
  const token = request.cookies.get(USER_SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const payload = verifyUserToken(token);
    if (!payload?.sub) return null;
    const { prisma } = await import("@/lib/prisma");
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, email: true, name: true, isActive: true } });
    return user?.isActive ? user : null;
  } catch {
    return null;
  }
}

