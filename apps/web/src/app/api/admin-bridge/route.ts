import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const callback = searchParams.get("callback") || "http://localhost:3003";
  
  const cookieStore = await cookies();
  
  // Try multiple cookie names to ensure resilience (HTTP vs HTTPS better-auth naming)
  const token = 
    cookieStore.get("better-auth.session_token")?.value ||
    cookieStore.get("__secure-better-auth.session_token")?.value ||
    cookieStore.get("better_auth_session_token")?.value;

  if (!token) {
    // Redirect to the web app login using the domain that the request came in on
    const host = request.headers.get("host") || "localhost:3000";
    const protocol = request.url.startsWith("https") ? "https" : "http";
    return NextResponse.redirect(`${protocol}//${host}/`);
  }

  // Redirect to admin console token-setting endpoint using the matching callback domain
  return NextResponse.redirect(`${callback}/api/set-session-token?token=${token}`);
}
