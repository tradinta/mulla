import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

function maskUsername(username: string): string {
  if (!username) return "";
  if (username === "SYSTEM_MINT" || username === "CENTRAL_RESERVE") {
    return username;
  }
  if (username.length <= 1) return username;
  if (username.length === 2) return username[0] + "*";
  return username[0] + "*".repeat(username.length - 2) + username[username.length - 1];
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const txid = searchParams.get("txid")?.trim();

    if (!txid) {
      return NextResponse.json({ error: "Transaction ID (txid) is required" }, { status: 400 });
    }

    const transaction = await prisma.transaction.findUnique({
      where: { id: txid },
    });

    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found on ledger" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      transaction: {
        id: transaction.id,
        refNumber: transaction.refNumber,
        type: transaction.type,
        senderUsername: maskUsername(transaction.senderUsername),
        receiverUsername: maskUsername(transaction.receiverUsername),
        amount: transaction.amount.toNumber(),
        fee: transaction.fee.toNumber(),
        status: transaction.status,
        note: transaction.note,
        createdAt: transaction.createdAt,
        metadata: transaction.metadata ? JSON.parse(transaction.metadata) : null,
      },
    });
  } catch (error: any) {
    console.error("Explore transaction error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
