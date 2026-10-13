import { NextResponse } from "next/server";

const SESSION_COOKIE = "admin_session";

// Protects all /admin pages except the login page itself.
// This only checks cookie PRESENCE (fast redirect for UX) - Edge
// middleware can't run jsonwebtoken (needs Node's crypto module).
// Real token verification happens server-side in the admin layout
// and every API route, which is what actually enforces auth.
export function middleware(request) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    if (!token) {
      const loginUrl = new URL("/admin/login", request.url);
      return NextResponse.redirect(loginUrl);
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
