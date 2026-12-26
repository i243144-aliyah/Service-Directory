import { redirect } from "next/navigation";
import { isEmailVerificationEnabled } from "@/lib/features";
import AccountForm from "@/components/AccountForm";
export default function ResetPasswordPage({ searchParams }) { if (!isEmailVerificationEnabled()) redirect("/login"); return <div><h1 className="text-2xl font-semibold mb-5">Reset password</h1><AccountForm mode="reset" token={searchParams?.token || ""} /></div>; }
