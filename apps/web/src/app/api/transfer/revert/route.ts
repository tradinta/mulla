import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { revertTransaction } from "@/lib/ledger/actions/revert";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { txid } = body;

    if (!txid) {
      return NextResponse.json({ error: "Transaction ID is required" }, { status: 400 });
    }

    // Load original transaction to verify it belongs to the user and is within 5 minutes
    const tx = await prisma.transaction.findUnique({
      where: { id: txid }
    });

    if (!tx) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    // Verify it is a F&F TRANSFER
    if (tx.type !== "TRANSFER") {
      return NextResponse.json({ error: "Only personal transfers can be self-reverted" }, { status: 400 });
    }

    // Verify user is sender
    if (tx.senderUsername !== session.user.username) {
      return NextResponse.json({ error: "You can only revert transfers sent by you" }, { status: 403 });
    }

    // Verify timeframe (5 minutes)
    const txTime = new Date(tx.createdAt).getTime();
    const nowTime = new Date().getTime();
    const diffMins = (nowTime - txTime) / (1000 * 60);

    if (diffMins > 5) {
      return NextResponse.json({ error: "Transfers can only be reverted within the first 5 minutes" }, { status: 400 });
    }

    // Call the core revert ledger transaction
    const result = await revertTransaction(txid, session.user.username);

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: "Transfer reverted successfully",
      txid: result.txid
    });
  } catch (error: any) {
    console.error("Revert route error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
