import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isEmailVerificationEnabled, isGoogleEnabled } from "@/lib/features";
import AccountForm from "@/components/AccountForm";
function safeNext(value) { return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : "/"; }
export default async function SignupPage({ searchParams }) {
  if (await getCurrentUser()) redirect("/");
  return <div><h1 className="text-2xl font-semibold mb-5">Create account</h1><AccountForm mode="signup" nextPath={safeNext(searchParams?.next)} googleEnabled={isGoogleEnabled()} verificationEnabled={isEmailVerificationEnabled()} /><p className="mt-4 text-sm">Already registered? <a className="underline" href="/login">Sign in</a></p></div>;
}
