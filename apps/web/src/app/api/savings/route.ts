import { auth } from "@/lib/auth";
import { depositToSavings, withdrawFromSavings, payoutSavingsInterest } from "@/lib/ledger";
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
    const { action, amount, currency } = body;

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: "Amount must be a positive number" }, { status: 400 });
    }

    const username = session.user.username;
    const selectedCurrency = currency === "USD" ? "USD" : "KES";

    if (action === "DEPOSIT") {
      const result = await depositToSavings(username, parsedAmount, selectedCurrency);
      if (!result.success) {
        return NextResponse.json({ error: result.message, txid: result.txid }, { status: 400 });
      }
      return NextResponse.json({ success: true, message: result.message, txid: result.txid, refNumber: result.refNumber });
    } else if (action === "WITHDRAW") {
      const result = await withdrawFromSavings(username, parsedAmount, selectedCurrency);
      if (!result.success) {
        return NextResponse.json({ error: result.message, txid: result.txid }, { status: 400 });
      }
      return NextResponse.json({ success: true, message: result.message, txid: result.txid, refNumber: result.refNumber });
    } else if (action === "INTEREST") {
      const result = await payoutSavingsInterest(username, parsedAmount, selectedCurrency);
      if (!result.success) {
        return NextResponse.json({ error: result.message, txid: result.txid }, { status: 400 });
      }
      return NextResponse.json({ success: true, message: result.message, txid: result.txid, refNumber: result.refNumber });
    } else {
      return NextResponse.json({ error: "Invalid savings action" }, { status: 400 });
    }
  } catch (error: any) {
    console.error("Savings error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
