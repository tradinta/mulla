import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { sendMoney } from "../../../../lib/ledger/actions/transfer";

function corsHeaders(req: Request) {
  const origin = req.headers.get("origin") || "*";
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Credentials": "true",
  };
}

export async function OPTIONS(req: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(req),
  });
}

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Missing or invalid authorization header" },
        { status: 401, headers: corsHeaders(req) }
      );
    }

    const apiKeySec = authHeader.split(" ")[1];
    
    // Find the merchant by their secret API key
    const merchantProfile = await prisma.businessProfile.findUnique({
      where: { apiKeySec },
      include: { user: true }
    });

    if (!merchantProfile) {
      return NextResponse.json(
        { error: "Invalid API key" },
        { status: 401, headers: corsHeaders(req) }
      );
    }

    const body = await req.json();
    const { receiver_username, amount, currency, description } = body;

    if (!receiver_username) {
      return NextResponse.json(
        { error: "Receiver username is required" },
        { status: 400, headers: corsHeaders(req) }
      );
    }

    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      return NextResponse.json(
        { error: "Amount must be a positive number" },
        { status: 400, headers: corsHeaders(req) }
      );
    }

    // Verify receiver exists
    const receiver = await prisma.user.findUnique({
      where: { username: receiver_username }
    });

    if (!receiver) {
      return NextResponse.json(
        { error: `Receiver @${receiver_username} not found` },
        { status: 404, headers: corsHeaders(req) }
      );
    }

    const merchantUsername = merchantProfile.user.username;
    const transferCurrency = (currency || "KES").toUpperCase() as "KES" | "USD";

    // Run the secure ledger transaction
    const ledgerResult = await sendMoney(
      merchantUsername,
      receiver_username,
      Number(amount),
      description || "Merchant transfer payout",
      transferCurrency
    );

    if (!ledgerResult.success) {
      return NextResponse.json(
        { error: ledgerResult.message || "Transfer failed" },
        { status: 400, headers: corsHeaders(req) }
      );
    }

    return NextResponse.json(
      {
        success: true,
        transactionId: ledgerResult.txid,
        message: ledgerResult.message
      },
      { headers: corsHeaders(req) }
    );
  } catch (error: any) {
    console.error("Merchant transfer/payout error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500, headers: corsHeaders(req) }
    );
  }
}
