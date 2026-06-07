import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  const origin = new URL(request.url).origin;

  if (!token) {
    return NextResponse.redirect(`${origin}/`);
  }

  const response = NextResponse.redirect(`${origin}/`);
  
  // Set the session token cookie on the matching domain for business suite
  response.cookies.set("better-auth.session_token", token, {
    path: "/",
    httpOnly: true,
    secure: false, // Allow non-https on localhost
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7 // 7 days
  });

  return response;
}
