import { NextResponse } from "next/server";
import { checkAdminAuth } from "../../../lib/auth-check";
import { getTransactionLineageTree } from "../../../../../web/src/lib/ledger";

export async function GET(request: Request) {
  const admin = await checkAdminAuth();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const txid = searchParams.get("txid");

  if (!txid) {
    return NextResponse.json({ error: "txid is required" }, { status: 400 });
  }

  try {
    const tree = await getTransactionLineageTree(txid);
    if (!tree) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, tree });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to load lineage tree" }, { status: 500 });
  }
}
