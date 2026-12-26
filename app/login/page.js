import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isEmailVerificationEnabled, isGoogleEnabled } from "@/lib/features";
import AccountForm from "@/components/AccountForm";
function safeNext(value) { return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : "/"; }
const loginErrors = { google_failed: "Google sign-in failed. Please try again.", google_unverified: "Google could not verify this email address.", disabled: "This account is disabled." };
export default async function LoginPage({ searchParams }) {
  if (await getCurrentUser()) redirect("/");
  const nextPath = safeNext(searchParams?.next);
  return <div><h1 className="text-2xl font-semibold mb-5">Sign in</h1>{loginErrors[searchParams?.error] && <p role="alert" className="mb-4 text-sm text-red-600">{loginErrors[searchParams.error]}</p>}<AccountForm mode="login" nextPath={nextPath} googleEnabled={isGoogleEnabled()} /><div className="mt-4 text-sm space-x-2">{isEmailVerificationEnabled() && <a className="underline" href="/forgot-password">Forgot password?</a>}<a className="underline" href={`/signup?next=${encodeURIComponent(nextPath)}`}>Sign up</a></div></div>;
}
