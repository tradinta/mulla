import { auth } from "@/lib/auth";
import { swapCurrencies } from "@/lib/ledger";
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
    const { fromCurrency, toCurrency, amount } = body;

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: "Amount must be a positive number" }, { status: 400 });
    }

    if (fromCurrency !== "KES" && fromCurrency !== "USD") {
      return NextResponse.json({ error: "Invalid fromCurrency" }, { status: 400 });
    }
    if (toCurrency !== "KES" && toCurrency !== "USD") {
      return NextResponse.json({ error: "Invalid toCurrency" }, { status: 400 });
    }
    if (fromCurrency === toCurrency) {
      return NextResponse.json({ error: "Cannot swap same currency" }, { status: 400 });
    }

    // Fixed exchange rate: 1 USD = 130 KES
    const rate = fromCurrency === "USD" ? 130.0 : (1.0 / 130.0);

    const result = await swapCurrencies(
      session.user.username,
      fromCurrency,
      toCurrency,
      parsedAmount,
      rate
    );

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      txid: result.txid,
      refNumber: result.refNumber
    });
  } catch (error: any) {
    console.error("Swap API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
