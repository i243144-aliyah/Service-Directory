"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AccountForm({ mode, token = "", nextPath = "/", googleEnabled = false, verificationEnabled = false }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const router = useRouter();

  async function submit(event) {
    event.preventDefault(); setError(""); setMessage("");
    if (mode === "signup" && password !== confirmPassword) { setError("Passwords do not match."); return; }
    setBusy(true);
    const endpoints = { login: "/api/auth/login", signup: "/api/auth/signup", forgot: "/api/auth/forgot-password", verify: "/api/auth/verify-email", reset: "/api/auth/reset-password" };
    const body = mode === "login" || mode === "signup" ? { email, password, ...(mode === "signup" ? { name } : {}) } : mode === "forgot" ? { email } : { token, ...(mode === "reset" ? { password } : {}) };
    try {
      const response = await fetch(endpoints[mode], { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Request failed.");
      if (mode === "login" || (mode === "signup" && data.user)) router.push(nextPath);
      else if (mode === "signup") setMessage("Check your email to verify your account.");
      else if (mode === "verify") setMessage("Your email is verified. You can now log in.");
      else if (mode === "reset") { setMessage("Password reset. You can now log in."); router.push("/login"); }
      else setMessage(data.message || "If an account exists, you will receive an email.");
      router.refresh();
    } catch (submitError) { setError(submitError.message); }
    finally { setBusy(false); }
  }

  async function resend() {
    setResending(true); setError("");
    try {
      const response = await fetch("/api/auth/resend-verification", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not resend verification email.");
      setMessage(data.message);
    } catch (resendError) { setError(resendError.message); }
    finally { setResending(false); }
  }

  const titles = { login: "Sign in", signup: "Create account", forgot: "Send reset link", verify: "Verify email", reset: "Reset password" };
  const passwordField = mode === "login" || mode === "signup" || mode === "reset";
  const showEmail = mode === "login" || mode === "signup" || mode === "forgot";
  return <div className="max-w-md space-y-4">
    <form onSubmit={submit} className="card-index p-5 space-y-4">
      {showEmail && <div><label htmlFor="account-email" className="block text-xs font-mono uppercase text-ink/50 mb-1">Email</label><input id="account-email" required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="w-full border border-line bg-white px-3 py-2 text-sm" /></div>}
      {mode === "signup" && <div><label htmlFor="account-name" className="block text-xs font-mono uppercase text-ink/50 mb-1">Name (optional)</label><input id="account-name" autoComplete="name" maxLength={120} value={name} onChange={(event) => setName(event.target.value)} className="w-full border border-line bg-white px-3 py-2 text-sm" /></div>}
      {passwordField && <div><label htmlFor="account-password" className="block text-xs font-mono uppercase text-ink/50 mb-1">Password</label><div className="flex"><input id="account-password" required type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "login" ? 1 : 8} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} className="min-w-0 flex-1 border border-line bg-white px-3 py-2 text-sm" /><button type="button" onClick={() => setShowPassword((value) => !value)} className="border border-line px-3 text-xs">{showPassword ? "Hide" : "Show"}</button></div>{mode !== "login" && <p className="mt-1 text-xs text-ink/50">Use 8 to 72 characters.</p>}</div>}
      {mode === "signup" && <div><label htmlFor="account-confirm-password" className="block text-xs font-mono uppercase text-ink/50 mb-1">Confirm password</label><input id="account-confirm-password" required type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={8} maxLength={72} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="w-full border border-line bg-white px-3 py-2 text-sm" /></div>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}{message && <p role="status" className="text-sm text-signal">{message}</p>}
      <button disabled={busy} className="bg-ink text-paper px-4 py-2 text-sm disabled:opacity-50">{busy ? "Please wait…" : titles[mode]}</button>
    </form>
    {mode === "signup" && verificationEnabled && message && <button disabled={resending} onClick={resend} className="text-sm underline disabled:opacity-50">{resending ? "Resending…" : "Resend verification email"}</button>}
    {googleEnabled && (mode === "login" || mode === "signup") && <a className="block card-index px-4 py-2 text-center text-sm" href={`/api/auth/google/start?next=${encodeURIComponent(nextPath)}`}>Continue with Google</a>}
  </div>;
}
