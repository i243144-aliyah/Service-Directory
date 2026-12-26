import { getCurrentUser } from "@/lib/auth";
import AccountLogoutButton from "@/components/AccountLogoutButton";

export default async function SiteLayout({ children }) {
  const user = await getCurrentUser();
  return (
    <>
      <header className="border-b border-line bg-ink text-paper">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href="/" className="font-mono text-lg tracking-tight">
            service<span className="text-signal">/</span>directory
          </a>
          <nav className="flex gap-4 text-xs font-mono">
            {user ? <><a href="/my-directory">My Directory</a><AccountLogoutButton /></> : <><a href="/login">Log in</a><a href="/signup">Sign up</a></>}
          </nav>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-6 py-10">{children}</main>
    </>
  );
}
