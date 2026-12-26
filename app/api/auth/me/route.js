import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
export async function GET(request) { const user=await requireUser(request); return NextResponse.json({user:user?{id:user.id,email:user.email,name:user.name}:null}); }
