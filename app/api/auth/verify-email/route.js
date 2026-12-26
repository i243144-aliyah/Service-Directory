import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isEmailVerificationEnabled } from "@/lib/features";
import { hashAccountToken } from "@/lib/userAccounts";
import { hasSameOrigin } from "@/lib/sameOrigin";
export async function POST(request) { if(!hasSameOrigin(request))return NextResponse.json({error:"Forbidden"},{status:403}); const {token}=await request.json(); const record=await prisma.accountToken.findUnique({where:{tokenHash:hashAccountToken(String(token||""))}}); if(!record||record.type!=="EMAIL_VERIFY"||record.usedAt||record.expiresAt<=new Date())return NextResponse.json({error:"Verification link is invalid or expired."},{status:400}); const used=await prisma.accountToken.updateMany({where:{id:record.id,type:"EMAIL_VERIFY",usedAt:null,expiresAt:{gt:new Date()}},data:{usedAt:new Date()}}); if(!used.count)return NextResponse.json({error:"Verification link is invalid or expired."},{status:400}); await prisma.user.update({where:{id:record.userId},data:{emailVerifiedAt:new Date()}}); return NextResponse.json({ok:true}); }
