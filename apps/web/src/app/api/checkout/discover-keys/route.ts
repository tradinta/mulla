import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const secretKey = url.searchParams.get("secret_key");

    if (secretKey) {
      const profile = await prisma.businessProfile.findUnique({
        where: { apiKeySec: secretKey },
        include: { user: true }
      });
      if (!profile) {
        return NextResponse.json({ error: "Profile not found for secret key" }, { status: 404 });
      }
      return NextResponse.json({
        publicKey: profile.apiKeyPub,
        secretKey: profile.apiKeySec,
        merchantUsername: profile.user.username
      });
    }

    // Otherwise, discover the first profile
    const profile = await prisma.businessProfile.findFirst({
      include: { user: true }
    });
    if (!profile) {
      return NextResponse.json({ error: "No business profiles found" }, { status: 404 });
    }
    return NextResponse.json({
      publicKey: profile.apiKeyPub,
      secretKey: profile.apiKeySec,
      merchantUsername: profile.user.username
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
