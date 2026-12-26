import { NextResponse } from "next/server";
import { USER_SESSION_COOKIE } from "@/lib/auth";
import { hasSameOrigin } from "@/lib/sameOrigin";
export async function POST(request) { if (!hasSameOrigin(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403 }); const response=NextResponse.json({ok:true}); response.cookies.set(USER_SESSION_COOKIE,"",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:0}); return response; }
