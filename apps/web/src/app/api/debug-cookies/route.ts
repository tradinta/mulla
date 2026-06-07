import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  const cookieStore = await cookies();
  const allCookies = cookieStore.getAll();
  return NextResponse.json({
    message: "Debugging cookies sent by browser",
    cookies: allCookies.map(c => ({ name: c.name, value: c.value ? c.value.substring(0, 10) + "..." : null }))
  });
}
