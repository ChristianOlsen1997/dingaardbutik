import { NextResponse, type NextRequest } from "next/server";
import { authConfigured, portalClient } from "@/lib/portal/auth";
export async function GET(request: NextRequest) {
  const code=request.nextUrl.searchParams.get("code");
  if (!code) return NextResponse.redirect(new URL("/auth/password/bekraeft",request.url));
  if(authConfigured() && code) {
    const client=await portalClient();
    const {error}=await client.auth.exchangeCodeForSession(code);
    if(!error) return NextResponse.redirect(new URL("/min-gaard/kodeord",request.url));
    if (error.name === "AuthPKCECodeVerifierMissingError" || error.code === "bad_code_verifier") {
      return NextResponse.redirect(new URL("/login?mode=reset&error=browser",request.url));
    }
  }
  return NextResponse.redirect(new URL("/login?mode=reset&error=link",request.url));
}
