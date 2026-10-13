import "./globals.css";

export const metadata = {
  title: "Service Directory",
  description: "Helpline numbers and service info, kept current by the operator.",
};

// This is the ONLY place <html>/<body> should be defined. Nested layouts
// (site + admin) each add their own header/nav inside this shell.
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
