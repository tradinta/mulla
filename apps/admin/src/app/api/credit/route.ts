import { NextResponse } from "next/server";
import { checkAdminAuth } from "../../../lib/auth-check";
import { creditUser } from "../../../../../web/src/lib/ledger";

export async function POST(request: Request) {
  const admin = await checkAdminAuth();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { username, amount, note, currency } = body;

    if (!username) {
      return NextResponse.json({ error: "Username is required" }, { status: 400 });
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json({ error: "Amount must be a positive number" }, { status: 400 });
    }

    if (currency !== "KES" && currency !== "USD") {
      return NextResponse.json({ error: "Currency must be KES or USD" }, { status: 400 });
    }

    const result = await creditUser(
      username.replace("@", "").trim(),
      parsedAmount,
      note || `Credited by administrator (${currency})`,
      currency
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
    return NextResponse.json({ error: error.message || "Failed to credit user" }, { status: 500 });
  }
}
