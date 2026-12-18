import { NextResponse, type NextRequest } from "next/server";
import { portalClient, authConfigured } from "@/lib/portal/auth";
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (authConfigured() && code) {
    const client = await portalClient();
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data } = await client.rpc("is_portal_admin");
      return NextResponse.redirect(
        new URL(data === true ? "/admin" : "/min-gaard", request.url),
      );
    }
  }
  return NextResponse.redirect(new URL("/login?error=link", request.url));
}
