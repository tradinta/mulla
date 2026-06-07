import { NextResponse } from "next/server";
import { checkAdminAuth } from "../../../lib/auth-check";
import { revertTransaction } from "../../../../../web/src/lib/ledger";

export async function POST(request: Request) {
  const admin = await checkAdminAuth();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { txid } = body;

    if (!txid) {
      return NextResponse.json({ error: "txid is required" }, { status: 400 });
    }

    const result = await revertTransaction(txid, admin.username || "admin");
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
    return NextResponse.json({ error: error.message || "Failed to revert transaction" }, { status: 500 });
  }
}
