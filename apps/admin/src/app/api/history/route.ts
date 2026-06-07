import { NextResponse } from "next/server";
import { prisma } from "../../../../../web/src/lib/prisma";
import { checkAdminAuth } from "../../../lib/auth-check";

export async function GET(request: Request) {
  const admin = await checkAdminAuth();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username");

  if (!username) {
    return NextResponse.json({ error: "Username is required" }, { status: 400 });
  }

  try {
    const transactions = await prisma.transaction.findMany({
      where: {
        OR: [
          { senderUsername: username },
          { receiverUsername: username }
        ]
      },
      orderBy: {
        refNumber: "desc" // we don't have a direct serial auto-increment, but refNumber or id works. Let's order by createdAt or just let it sort
      }
    });

    const parsedTransactions = transactions.map((tx: any) => ({
      ...tx,
      amount: parseFloat(tx.amount.toString()),
      fee: parseFloat(tx.fee.toString())
    }));

    return NextResponse.json({ success: true, transactions: parsedTransactions });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to load history" }, { status: 500 });
  }
}
