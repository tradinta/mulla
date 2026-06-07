import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    const response = await fetch("http://localhost:3000/api/auth/sign-in/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status });
    }

    const nextResponse = NextResponse.json({ success: true, user: data.user });
    
    // Copy Set-Cookie headers from the better-auth response to this response
    const cookiesToForward = response.headers.getSetCookie();
    if (cookiesToForward && cookiesToForward.length > 0) {
      cookiesToForward.forEach((cookieStr) => {
        nextResponse.headers.append("set-cookie", cookieStr);
      });
    }

    return nextResponse;
  } catch (error: any) {
    console.error("Login proxy error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
