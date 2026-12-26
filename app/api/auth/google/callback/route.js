import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isGoogleEnabled } from "@/lib/features";
import { USER_SESSION_COOKIE, signUserToken } from "@/lib/auth";
import { normalizeEmail } from "@/lib/userAccounts";

const COOKIE = "google_oauth";
const secret = () => process.env.USER_JWT_SECRET || process.env.JWT_SECRET;
function clearOAuthCookie(response) {
  response.cookies.set(COOKIE, "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
  return response;
}
function failure(request, reason = "google_failed") {
  return clearOAuthCookie(NextResponse.redirect(new URL(`/login?error=${reason}`, request.url), 302));
}
function safeNext(value) {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : "/";
}

export async function GET(request) {
  if (!isGoogleEnabled()) return new NextResponse(null, { status: 404 });
  const params = request.nextUrl.searchParams;
  if (params.has("error")) return failure(request);
  const code = params.get("code");
  const state = params.get("state");
  const cookie = request.cookies.get(COOKIE)?.value;
  if (!code || !state || !cookie || !secret()) return failure(request);

  try {
    const oauth = jwt.verify(cookie, secret());
    if (!oauth || oauth.state !== state || !oauth.verifier) return failure(request);

    const redirectUri = `${process.env.APP_URL.replace(/\/$/, "")}/api/auth/google/callback`;
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      cache: "no-store",
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
        code_verifier: oauth.verifier,
      }),
    });
    if (!tokenResponse.ok) return failure(request);
    const tokens = await tokenResponse.json();
    if (typeof tokens.access_token !== "string") return failure(request);

    const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
      cache: "no-store",
    });
    if (!profileResponse.ok) return failure(request);
    const profile = await profileResponse.json();
    if (typeof profile.email !== "string" || profile.email_verified !== true) return failure(request, "google_unverified");

    const email = normalizeEmail(profile.email);
    const googleId = String(profile.sub || "");
    if (!googleId) return failure(request);
    let user = await prisma.user.findUnique({ where: { googleId } });
    if (!user) {
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        user = await prisma.user.update({
          where: { id: existing.id },
          data: { googleId, emailVerifiedAt: existing.emailVerifiedAt || new Date(), name: existing.name || profile.name || null },
        });
      } else {
        user = await prisma.user.create({ data: { email, googleId, name: profile.name || null, emailVerifiedAt: new Date(), passwordHash: null } });
      }
    }
    if (!user.isActive) return failure(request, "disabled");

    const response = clearOAuthCookie(NextResponse.redirect(new URL(safeNext(oauth.next), request.url), 302));
    response.cookies.set(USER_SESSION_COOKIE, signUserToken(user), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 604800 });
    return response;
  } catch {
    return failure(request);
  }
}
