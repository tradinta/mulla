import { prisma } from "./src/lib/prisma.js";

async function check() {
  try {
    console.log("=== BUSINESS PROFILES ===");
    const profiles = await prisma.businessProfile.findMany({
      include: { user: true }
    });
    profiles.forEach(p => {
      console.log(`ID: ${p.id}, User: @${p.user.username}, PubKey: ${p.apiKeyPub}, SecKey: ${p.apiKeySec}`);
    });

    console.log("\n=== CHECKOUT SESSIONS ===");
    const sessions = await prisma.checkoutSession.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5
    });
    sessions.forEach(s => {
      console.log(`ID: ${s.id}, MerchantId: ${s.merchantId}, Amount: ${s.amount}, Status: ${s.status}, CustomerId: ${s.customerId}`);
    });
  } catch (err) {
    console.error("Query failed:", err);
  } finally {
    await prisma.$disconnect();
  }
}

check();
