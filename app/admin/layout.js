import { cookies } from "next/headers";
import { verifyAdminToken, SESSION_COOKIE } from "@/lib/auth";
import LogoutButton from "./LogoutButton";

function getAdmin() {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

// NOTE: real enforcement happens per-API-route (requireAdmin) since that's
// where data actually moves. This layout just controls what chrome shows;
// middleware.js handles the redirect-to-login for page navigations.
export default function AdminLayout({ children }) {
  const admin = getAdmin();

  return (
    <>
      <header className="border-b border-line bg-ink text-paper">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href="/admin" className="font-mono text-lg tracking-tight">
            operator<span className="text-signal">/</span>console
          </a>
          <nav className="flex items-center gap-4 text-xs font-mono text-paper/70">
            {admin && (
              <>
                <a href="/admin/categories" className="hover:text-paper">categories</a>
                <a href="/admin/attributes" className="hover:text-paper">attributes</a>
                <a href="/admin/services" className="hover:text-paper">services</a>
              </>
            )}
            <a href="/" className="hover:text-paper">public site →</a>
            {admin && <LogoutButton />}
          </nav>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-6 py-10">{children}</main>
    </>
  );
}
