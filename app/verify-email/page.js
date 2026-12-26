import { redirect } from "next/navigation";
import { isEmailVerificationEnabled } from "@/lib/features";
import VerifyEmail from "@/components/VerifyEmail";
export default function VerifyEmailPage({ searchParams }) { if (!isEmailVerificationEnabled()) redirect("/"); return <div className="max-w-md"><h1 className="text-2xl font-semibold mb-5">Verify email</h1><VerifyEmail token={searchParams?.token || ""} /></div>; }
