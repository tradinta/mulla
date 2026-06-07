import { NextResponse } from "next/server";
import { checkAdminAuth } from "../../../lib/auth-check";
import { toggleFreezeTransaction } from "../../../../../web/src/lib/ledger";

export async function POST(request: Request) {
  const admin = await checkAdminAuth();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { txid, isFrozen } = body;

    if (!txid || isFrozen === undefined) {
      return NextResponse.json({ error: "txid and isFrozen are required" }, { status: 400 });
    }

    const result = await toggleFreezeTransaction(txid, !!isFrozen);
    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: result.message });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update freeze status" }, { status: 500 });
  }
}
