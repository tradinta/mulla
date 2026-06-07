import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    // Fetch latest user data from DB to get fresh balance/savings
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        balance: true,
        savings: true,
        balanceUSD: true,
        savingsUSD: true,
        role: true,
        isSuspended: true,
        overdraftLimit: true,
        image: true,
      },
    });

    if (!user) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    // Auto-promote first user to admin
    let finalRole = user.role;
    if (user.role !== "admin") {
      const userCount = await prisma.user.count();
      if (userCount === 1) {
        await prisma.user.update({
          where: { id: user.id },
          data: { role: "admin" }
        });
        finalRole = "admin";
      }
    }

    // Fetch user transactions (where user is sender OR receiver)
    const transactions = await prisma.transaction.findMany({
      where: {
        OR: [
          { senderUsername: user.username },
          { receiverUsername: user.username },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    // Format transaction values to float/numbers for JSON
    const formattedTransactions = transactions.map((t: any) => ({
      ...t,
      amount: t.amount.toNumber(),
      fee: t.fee.toNumber(),
    }));

    return NextResponse.json({
      authenticated: true,
      user: {
        ...user,
        role: finalRole,
        balance: user.balance.toNumber(),
        savings: user.savings.toNumber(),
        balanceUSD: user.balanceUSD.toNumber(),
        savingsUSD: user.savingsUSD.toNumber(),
        overdraftLimit: user.overdraftLimit.toNumber(),
      },
      transactions: formattedTransactions,
    });
  } catch (error: any) {
    console.error("API user error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
