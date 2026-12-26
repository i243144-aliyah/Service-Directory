import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { isEmailVerificationEnabled } from "@/lib/features";
import { signUserToken, USER_SESSION_COOKIE } from "@/lib/auth";
import { normalizeEmail } from "@/lib/userAccounts";
import { hasSameOrigin } from "@/lib/sameOrigin";
const DUMMY_HASH = bcrypt.hashSync("not-a-real-user-password", 12);
export async function POST(request) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { email, password } = await request.json(); const user = await prisma.user.findUnique({ where: { email: normalizeEmail(email) } });
  const matches = await bcrypt.compare(typeof password === "string" ? password : "", user?.passwordHash || DUMMY_HASH);
  if (!user || !user.passwordHash || !matches) return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  if (!user.isActive) return NextResponse.json({ error: "This account is disabled." }, { status: 403 });
  if (isEmailVerificationEnabled() && !user.emailVerifiedAt) return NextResponse.json({ error: "Please verify your email first." }, { status: 403 });
  const safeUser = { id: user.id, email: user.email, name: user.name };
  const response = NextResponse.json({ user: safeUser }); response.cookies.set(USER_SESSION_COOKIE, signUserToken(user), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 604800 }); return response;
}
