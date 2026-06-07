import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";

function corsHeaders(req: Request) {
  const origin = req.headers.get("origin") || "*";
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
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

export async function GET(
  req: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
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
      where: { apiKeySec }
    });

    if (!merchantProfile) {
      return NextResponse.json(
        { error: "Invalid API key" },
        { status: 401, headers: corsHeaders(req) }
      );
    }

    const { sessionId } = await params;
    const session = await prisma.checkoutSession.findUnique({
      where: { id: sessionId }
    });

    if (!session) {
      return NextResponse.json(
        { error: "Checkout session not found" },
        { status: 404, headers: corsHeaders(req) }
      );
    }

    // Verify this session belongs to this merchant
    if (session.merchantId !== merchantProfile.id) {
      return NextResponse.json(
        { error: "Unauthorized access to this session" },
        { status: 403, headers: corsHeaders(req) }
      );
    }

    return NextResponse.json(
      {
        id: session.id,
        amount: Number(session.amount),
        currency: session.currency,
        product_name: session.productName,
        product_description: session.productDescription,
        status: session.status,
        customerId: session.customerId,
        transactionId: session.transactionId,
        failure_reason: session.failureReason,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt
      },
      { headers: corsHeaders(req) }
    );
  } catch (error: any) {
    console.error("Developer session retrieval error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500, headers: corsHeaders(req) }
    );
  }
}
