import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { isEmailVerificationEnabled } from "@/lib/features";
import { USER_SESSION_COOKIE, signUserToken } from "@/lib/auth";
import { normalizeEmail, issueAccountToken, accountUrl, sendAccountEmail } from "@/lib/userAccounts";
import { hasSameOrigin } from "@/lib/sameOrigin";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export async function POST(request) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json(); const email = normalizeEmail(body.email); const password = body.password; const name = typeof body.name === "string" ? body.name.trim() : null;
  if (!EMAIL.test(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  if (typeof password !== "string" || password.length < 8 || password.length > 72) return NextResponse.json({ error: "Password must be between 8 and 72 characters." }, { status: 400 });
  if (name && name.length > 120) return NextResponse.json({ error: "Name must be 120 characters or fewer." }, { status: 400 });
  const enabled = isEmailVerificationEnabled();
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return enabled ? NextResponse.json({ message: "Check your email to verify your account." }) : NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  const user = await prisma.user.create({ data: { email, name: name || null, passwordHash: await bcrypt.hash(password, 12), emailVerifiedAt: enabled ? null : new Date() }, select: { id: true, email: true, name: true } });
  if (enabled) {
    const token = await issueAccountToken(user, "EMAIL_VERIFY", 24);
    const sent = await sendAccountEmail({ to: email, subject: "Verify your email", text: `Verify your email: ${accountUrl("/verify-email", token)}` });
    if (!sent) return NextResponse.json({ message: "Check your email to verify your account." });
    return NextResponse.json({ message: "Check your email to verify your account." });
  }
  const response = NextResponse.json({ user }, { status: 201 });
  response.cookies.set(USER_SESSION_COOKIE, signUserToken(user), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 604800 });
  return response;
}
