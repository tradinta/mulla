import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import { sendMoney } from "../../../../lib/ledger/actions/transfer";

export async function POST(req: Request) {
  try {
    // 1. Get authenticated customer session
    const customerSession = await auth.api.getSession({
      headers: await headers(),
    });

    if (!customerSession || !customerSession.user) {
      return NextResponse.json({ error: "Unauthorized. Please login to complete your payment." }, { status: 401 });
    }

    const body = await req.json();
    const { session_id, action } = body; // action is either 'pay' or 'cancel'

    if (!session_id) {
      return NextResponse.json({ error: "Session ID is required" }, { status: 400 });
    }

    // Fetch the checkout session
    const checkoutSession = await prisma.checkoutSession.findUnique({
      where: { id: session_id }
    });

    if (!checkoutSession) {
      return NextResponse.json({ error: "Checkout session not found" }, { status: 404 });
    }

    if (checkoutSession.status !== "pending") {
      return NextResponse.json({ error: `Checkout session already resolved with status: ${checkoutSession.status}` }, { status: 400 });
    }

    // Fetch the merchant business profile to know who receives the money
    const merchantProfile = await prisma.businessProfile.findUnique({
      where: { id: checkoutSession.merchantId },
      include: { user: true }
    });

    if (!merchantProfile) {
      return NextResponse.json({ error: "Merchant profile not found" }, { status: 404 });
    }

    const customerUsername = customerSession.user.username;
    const merchantUsername = merchantProfile.user.username;

    // A customer cannot pay themselves (e.g. if they are logged in as the merchant)
    if (customerUsername === merchantUsername) {
      return NextResponse.json({ error: "You cannot pay yourself. Please switch accounts." }, { status: 400 });
    }

    if (action === "cancel") {
      // Update session to canceled
      const updatedSession = await prisma.checkoutSession.update({
        where: { id: session_id },
        data: {
          status: "canceled",
          failureReason: "user_canceled",
          customerId: customerSession.user.id
        }
      });

      // Build cancel redirect URL
      const redirectUrl = new URL(updatedSession.cancelUrl);
      redirectUrl.searchParams.set("session_id", updatedSession.id);
      redirectUrl.searchParams.set("status", "canceled");
      redirectUrl.searchParams.set("reason", "user_canceled");

      return NextResponse.json({
        success: true,
        redirectUrl: redirectUrl.toString()
      });
    }

    if (action === "pay") {
      const amount = Number(checkoutSession.amount);
      const currency = checkoutSession.currency as "KES" | "USD";

      // Execute standard ledger transfer
      const ledgerResult = await sendMoney(
        customerUsername,
        merchantUsername,
        amount,
        `Payment for ${checkoutSession.productName} via Mulla Checkout`,
        currency
      );

      if (!ledgerResult.success) {
        // Update session to failed
        const updatedSession = await prisma.checkoutSession.update({
          where: { id: session_id },
          data: {
            status: "failed",
            failureReason: ledgerResult.message || "declined",
            customerId: customerSession.user.id
          }
        });

        const redirectUrl = new URL(updatedSession.cancelUrl);
        redirectUrl.searchParams.set("session_id", updatedSession.id);
        redirectUrl.searchParams.set("status", "failed");
        redirectUrl.searchParams.set("reason", ledgerResult.message || "declined");

        return NextResponse.json({
          success: false,
          error: ledgerResult.message || "Payment failed",
          redirectUrl: redirectUrl.toString()
        });
      }

      // Update session to succeeded
      const updatedSession = await prisma.checkoutSession.update({
        where: { id: session_id },
        data: {
          status: "succeeded",
          customerId: customerSession.user.id,
          transactionId: ledgerResult.txid
        }
      });

      const redirectUrl = new URL(updatedSession.successUrl);
      redirectUrl.searchParams.set("session_id", updatedSession.id);
      redirectUrl.searchParams.set("status", "succeeded");

      return NextResponse.json({
        success: true,
        redirectUrl: redirectUrl.toString()
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    console.error("Confirm checkout session error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
