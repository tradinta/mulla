import { auth } from "@/lib/auth";
import { cashOut } from "@/lib/ledger";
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
    const { amount, isInstant, currency } = body;

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: "Amount must be a positive number" }, { status: 400 });
    }

    const selectedCurrency = currency === "USD" ? "USD" : "KES";

    const result = await cashOut(
      session.user.username,
      parsedAmount,
      !!isInstant,
      selectedCurrency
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
    console.error("Cashout API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
