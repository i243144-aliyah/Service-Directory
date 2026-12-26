import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isEmailVerificationEnabled } from "@/lib/features";
import { normalizeEmail, issueAccountToken, accountUrl, sendAccountEmail } from "@/lib/userAccounts";
import { hasSameOrigin } from "@/lib/sameOrigin";
export async function POST(request) { if(!hasSameOrigin(request))return NextResponse.json({error:"Forbidden"},{status:403}); if(!isEmailVerificationEnabled())return NextResponse.json({error:"Not found"},{status:404}); const {email}=await request.json(); const user=await prisma.user.findUnique({where:{email:normalizeEmail(email)}}); if(user?.isActive&&(user.passwordHash||user.googleId)){const token=await issueAccountToken(user,"PASSWORD_RESET",1);await sendAccountEmail({to:user.email,subject:"Reset your password",text:`Reset your password: ${accountUrl("/reset-password",token)}`});} return NextResponse.json({message:"If an active account exists for this email, a reset link has been sent."}); }
