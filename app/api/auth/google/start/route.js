import { randomBytes, createHash } from "node:crypto";
import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";
import { isGoogleEnabled } from "@/lib/features";

const COOKIE = "google_oauth";
const secret = () => process.env.USER_JWT_SECRET || process.env.JWT_SECRET;
function safeNext(value) {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : "/";
}

export async function GET(request) {
  if (!isGoogleEnabled()) return new NextResponse(null, { status: 404 });

  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  const redirectUri = `${process.env.APP_URL.replace(/\/$/, "")}/api/auth/google/callback`;
  const authorization = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorization.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();

  const response = NextResponse.redirect(authorization, 302);
  response.cookies.set(COOKIE, jwt.sign({ state, verifier, next }, secret(), { expiresIn: "10m" }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return response;
}
