import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

function corsHeaders(req: Request) {
  const origin = req.headers.get("origin") || "*";
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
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
    const { amount, currency, product_name, product_description, success_url, cancel_url } = body;

    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      return NextResponse.json(
        { error: "Amount must be a positive number" },
        { status: 400, headers: corsHeaders(req) }
      );
    }

    if (!product_name) {
      return NextResponse.json(
        { error: "Product name is required" },
        { status: 400, headers: corsHeaders(req) }
      );
    }

    if (!success_url || !cancel_url) {
      return NextResponse.json(
        { error: "Success and cancel URLs are required" },
        { status: 400, headers: corsHeaders(req) }
      );
    }

    // Generate a unique session ID
    const sessionId = "cs_test_" + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

    // Create the session in the database
    const session = await prisma.checkoutSession.create({
      data: {
        id: sessionId,
        merchantId: merchantProfile.id,
        amount: Number(amount),
        currency: (currency || "KES").toUpperCase(),
        productName: product_name,
        productDescription: product_description || "",
        successUrl: success_url,
        cancelUrl: cancel_url,
        status: "pending"
      }
    });

    // Return the session ID and the URL to redirect the user to (our port 3000 checkout page)
    return NextResponse.json(
      {
        id: session.id,
        url: `http://localhost:3000/checkout?session_id=${session.id}`
      },
      { headers: corsHeaders(req) }
    );
  } catch (error: any) {
    console.error("Checkout session creation error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500, headers: corsHeaders(req) }
    );
  }
}

// GET handler to retrieve session details for checkout page
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("session_id");

    if (!sessionId) {
      return NextResponse.json(
        { error: "Session ID is required" },
        { status: 400, headers: corsHeaders(req) }
      );
    }

    const session = await prisma.checkoutSession.findUnique({
      where: { id: sessionId }
    });

    if (!session) {
      return NextResponse.json(
        { error: "Checkout session not found" },
        { status: 404, headers: corsHeaders(req) }
      );
    }

    // Get the merchant details
    const merchantProfile = await prisma.businessProfile.findUnique({
      where: { id: session.merchantId },
      include: { user: true }
    });

    if (!merchantProfile) {
      return NextResponse.json(
        { error: "Merchant profile not found" },
        { status: 404, headers: corsHeaders(req) }
      );
    }

    return NextResponse.json(
      {
        session: {
          id: session.id,
          amount: Number(session.amount),
          currency: session.currency,
          productName: session.productName,
          productDescription: session.productDescription,
          status: session.status,
          successUrl: session.successUrl,
          cancelUrl: session.cancelUrl,
          failureReason: session.failureReason
        },
        merchant: {
          companyName: merchantProfile.companyName,
          description: merchantProfile.description,
          logoUrl: merchantProfile.logoUrl,
          username: merchantProfile.user.username
        }
      },
      { headers: corsHeaders(req) }
    );
  } catch (error: any) {
    console.error("Checkout session retrieval error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500, headers: corsHeaders(req) }
    );
  }
}
