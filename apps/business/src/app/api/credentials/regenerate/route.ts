import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "../../../../../../web/src/lib/auth";
import { prisma } from "../../../../../../web/src/lib/prisma";

export async function POST() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rand1 = Math.random().toString(36).substring(2, 15);
    const rand2 = Math.random().toString(36).substring(2, 15);

    const pubKey = `pk_test_mulla_${rand1}`;
    const secKey = `sk_test_mulla_${rand2}`;

    const profile = await prisma.businessProfile.upsert({
      where: { userId: session.user.id },
      update: {
        apiKeyPub: pubKey,
        apiKeySec: secKey
      },
      create: {
        userId: session.user.id,
        companyName: session.user.name + " Corp",
        description: "Premium payments powered by Mulla Payment Gateway.",
        logoUrl: session.user.image || "https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?auto=format&fit=crop&q=80&w=200",
        apiKeyPub: pubKey,
        apiKeySec: secKey
      }
    });

    return NextResponse.json({
      success: true,
      pubKey: profile.apiKeyPub,
      secKey: profile.apiKeySec
    });
  } catch (err: any) {
    console.error("Credentials regeneration failed:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
