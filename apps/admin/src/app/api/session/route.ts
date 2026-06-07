import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { checkAdminAuthDetailed } from "../../../lib/auth-check";

export async function GET() {
  const cookieStore = await cookies();
  const allCookies = cookieStore.getAll();
  const result = await checkAdminAuthDetailed();
  if (result.reason !== "AUTHORIZED") {
    return NextResponse.json({
      authenticated: false,
      reason: result.reason,
      cookies: allCookies.map(c => ({ name: c.name, value: c.value ? c.value.substring(0, 5) + "..." : null })),
      databaseUrlStatus: {
        present: !!process.env.DATABASE_URL,
        startsWithPostgres: process.env.DATABASE_URL ? process.env.DATABASE_URL.startsWith("postgresql") : false,
        prefix: process.env.DATABASE_URL ? process.env.DATABASE_URL.substring(0, 15) : "none"
      },
      user: result.user ? {
        id: result.user.id,
        name: result.user.name,
        username: result.user.username,
        email: result.user.email,
        role: result.user.role,
        image: result.user.image
      } : null,
      error: result.reason === "FORBIDDEN_ROLE" ? "Forbidden" : "Unauthorized"
    });
  }

  const admin = result.user!;
  return NextResponse.json({
    authenticated: true,
    user: {
      id: admin.id,
      name: admin.name,
      username: admin.username,
      email: admin.email,
      role: admin.role,
      image: admin.image
    }
  });
}
