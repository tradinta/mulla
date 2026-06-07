import { headers } from "next/headers";
import { auth } from "../../../web/src/lib/auth";
import { prisma } from "../../../web/src/lib/prisma";

export async function checkAdminAuth() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) return null;

    if (session.user.role !== "admin") {
      return null;
    }

    return session.user;
  } catch (e) {
    console.error("checkAdminAuth error:", e);
    return null;
  }
}

export async function checkAdminAuthDetailed() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    console.log("[AuthCheck] getSession result:", !!session);
    if (session) {
      console.log("[AuthCheck] getSession user role:", session.user.role);
    }

    if (!session || !session.user) {
      return { user: null, reason: "NO_TOKEN" };
    }

    if (session.user.role !== "admin") {
      return { user: session.user, reason: "FORBIDDEN_ROLE" };
    }

    return { user: session.user, reason: "AUTHORIZED" };
  } catch (e: any) {
    console.error("checkAdminAuthDetailed error:", e);
    return { user: null, reason: "ERROR: " + e.message };
  }
}
