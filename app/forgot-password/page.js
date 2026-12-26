import { redirect } from "next/navigation";
import { isEmailVerificationEnabled } from "@/lib/features";
import AccountForm from "@/components/AccountForm";
export default function ForgotPasswordPage() { if (!isEmailVerificationEnabled()) redirect("/login"); return <div><h1 className="text-2xl font-semibold mb-5">Forgot password</h1><AccountForm mode="forgot" /></div>; }
