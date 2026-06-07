import { auth } from "@/lib/auth";
import { sendMoney } from "@/lib/ledger";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { receiverUsername, amount, note, currency } = body;

    if (!receiverUsername || typeof receiverUsername !== "string") {
      return NextResponse.json({ error: "Receiver username is required" }, { status: 400 });
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: "Amount must be a positive number" }, { status: 400 });
    }

    const cleanReceiver = receiverUsername.replace("@", "").trim();

    if (currency && currency !== "KES" && currency !== "USD") {
      return NextResponse.json({ error: "Invalid currency. Must be KES or USD" }, { status: 400 });
    }

    const result = await sendMoney(
      session.user.username,
      cleanReceiver,
      parsedAmount,
      note || "",
      currency || "KES"
    );

    if (!result.success) {
      return NextResponse.json({ error: result.message, txid: result.txid }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      txid: result.txid,
      refNumber: result.refNumber,
    });
  } catch (error: any) {
    console.error("Transfer error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
