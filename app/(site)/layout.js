export default function SiteLayout({ children }) {
  return (
    <>
      <header className="border-b border-line bg-ink text-paper">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href="/" className="font-mono text-lg tracking-tight">
            service<span className="text-signal">/</span>directory
          </a>
          <a href="/admin" className="text-xs font-mono text-paper/60 hover:text-paper">
            operator console →
          </a>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-6 py-10">{children}</main>
    </>
  );
}
