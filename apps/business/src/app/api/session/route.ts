import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "../../../../../web/src/lib/auth";
import { prisma } from "../../../../../web/src/lib/prisma";

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json({ authenticated: false, reason: "NO_TOKEN" });
    }

    // Find or create BusinessProfile for the merchant
    let profile = await prisma.businessProfile.findUnique({
      where: { userId: session.user.id },
      include: { user: true }
    });

    if (!profile) {
      const rand1 = Math.random().toString(36).substring(2, 15);
      const rand2 = Math.random().toString(36).substring(2, 15);
      const randTill = Math.floor(10000000 + Math.random() * 90000000).toString();
      
      // Fetch user details to link profile
      const user = await prisma.user.findUnique({
        where: { id: session.user.id }
      });
      
      profile = await prisma.businessProfile.create({
        data: {
          userId: session.user.id,
          companyName: session.user.name + " Corp",
          description: "Premium payments powered by Mulla Payment Gateway.",
          logoUrl: session.user.image || "https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?auto=format&fit=crop&q=80&w=200",
          apiKeyPub: `pk_test_mulla_${rand1}`,
          apiKeySec: `sk_test_mulla_${rand2}`,
          tillNumber: randTill
        },
        include: { user: true }
      });
    } else if (!profile.tillNumber) {
      const randTill = Math.floor(10000000 + Math.random() * 90000000).toString();
      profile = await prisma.businessProfile.update({
        where: { id: profile.id },
        data: { tillNumber: randTill },
        include: { user: true }
      });
    }

    const merchantUsername = profile.user.username;
    
    // Fetch real ledger transactions for this merchant
    const dbTransactions = await prisma.transaction.findMany({
      where: {
        OR: [
          { senderUsername: merchantUsername },
          { receiverUsername: merchantUsername }
        ]
      },
      orderBy: { createdAt: "desc" },
      take: 50
    });

    const transactions = dbTransactions.map((tx: any) => {
      const isIncoming = tx.receiverUsername === merchantUsername;
      return {
        id: tx.id,
        customerEmail: isIncoming ? `@${tx.senderUsername}` : `@${tx.receiverUsername}`,
        amount: Number(tx.amount),
        fee: Number(tx.fee),
        currency: tx.currency,
        date: tx.createdAt.toISOString(),
        status: tx.status === "SUCCESS" ? "succeeded" : tx.status === "FAILED" ? "failed" : "pending",
        type: tx.type,
        refNumber: tx.refNumber
      };
    });

    return NextResponse.json({
      authenticated: true,
      user: {
        id: session.user.id,
        name: session.user.name,
        username: session.user.username,
        email: session.user.email,
        role: session.user.role,
        image: session.user.image,
      },
      business: {
        companyName: profile.companyName,
        description: profile.description,
        logoUrl: profile.logoUrl,
        pubKey: profile.apiKeyPub,
        secKey: profile.apiKeySec,
        tillNumber: profile.tillNumber,
        balanceKES: Number(profile.user.balance),
        balanceUSD: Number(profile.user.balanceUSD),
        username: merchantUsername
      },
      transactions
    });
  } catch (error: any) {
    console.error("Session fetch error:", error);
    return NextResponse.json({ authenticated: false, reason: "ERROR: " + error.message });
  }
}
