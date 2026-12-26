"use client";
import { useEffect, useState } from "react";
export default function VerifyEmail({ token }) {
  const [status, setStatus] = useState("Verifying your email…");
  const [verified, setVerified] = useState(false);
  useEffect(() => { let active = true; fetch("/api/auth/verify-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) }).then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "Verification failed."); if (active) { setVerified(true); setStatus("Your email is verified."); } }).catch((error) => { if (active) setStatus(error.message); }); return () => { active = false; }; }, [token]);
  return <div><p role="status" className="text-sm">{status}</p>{verified && <a href="/login" className="mt-4 inline-block underline">Go to login</a>}</div>;
}
