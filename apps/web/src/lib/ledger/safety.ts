import { prisma } from "../prisma";
import { Decimal } from "@prisma/client/runtime/library";

export function generateRef(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let ref = "REF-";
  for (let i = 0; i < 8; i++) {
    ref += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return ref;
}

export function calculateFee(amount: number, type: string, currency: string = "KES"): number {
  if (type !== "TRANSFER") return 0;
  const rawFee = amount * 0.01;
  if (currency === "USD") {
    return Math.min(Math.max(rawFee, 0.01), 10.00);
  }
  return Math.min(Math.max(rawFee, 0.10), 10.00);
}

export async function ensureCentralReserveExists(tx: any) {
  let reserve = await tx.user.findUnique({
    where: { username: "CENTRAL_RESERVE" }
  });
  if (!reserve) {
    reserve = await tx.user.create({
      data: {
        id: "central-reserve-uid",
        name: "Central Reserve",
        email: "reserve@mulla.internal",
        emailVerified: true,
        username: "CENTRAL_RESERVE",
        balance: new Decimal(0.0),
        savings: new Decimal(0.0),
        balanceUSD: new Decimal(0.0),
        savingsUSD: new Decimal(0.0),
        role: "system",
        createdAt: new Date(),
        updatedAt: new Date(),
        isSuspended: false,
        overdraftLimit: new Decimal(0.0)
      }
    });
  }
  return reserve;
}

export async function triggerRealtimeNotification(event: string, transaction: any, status: "SUCCESS" | "FAILED" = "SUCCESS") {
  try {
    const cleanTx = {
      ...transaction,
      amount: Number(transaction.amount),
      fee: Number(transaction.fee),
    };
    await fetch("http://localhost:3005/notify-transaction", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, event, transaction: cleanTx })
    });
  } catch (err) {
    console.error("Failed to trigger real-time notification via NestJS:", err);
  }
}

export async function getUserUnfrozenBalance(
  username: string,
  currency: string,
  tx: any
): Promise<{ balance: number; unfrozen: number; frozen: number }> {
  const user = await tx.user.findUnique({
    where: { username }
  });

  if (!user) return { balance: 0, unfrozen: 0, frozen: 0 };
  if (username === "CENTRAL_RESERVE" || username === "SYSTEM_MINT") {
    const bal = currency === "USD" ? Number(user.balanceUSD) : Number(user.balance);
    return { balance: bal, unfrozen: bal, frozen: 0 };
  }

  const dbBalance = currency === "USD" ? Number(user.balanceUSD) : Number(user.balance);
  const verifiableBalance = await getUserVerifiableBalance(username, currency, tx);
  const balance = Math.min(dbBalance, verifiableBalance);

  const incoming = await prisma.transaction.findMany({
    where: {
      receiverUsername: username,
      currency: currency,
      status: "SUCCESS"
    }
  });

  let frozen = 0;
  for (const t of incoming) {
    if (t.metadata) {
      try {
        const meta = JSON.parse(t.metadata);
        if (meta.frozen === true) {
          frozen += Number(t.amount);
        }
      } catch (e) {
        // ignore parse error
      }
    }
  }

  const unfrozen = Math.max(0, balance - frozen);
  return { balance: dbBalance, unfrozen, frozen };
}

// In-memory cache to store verified transaction IDs
const verifiedCache = new Set<string>();

export async function isTransactionVerified(
  txId: string,
  tx: any,
  visited = new Set<string>()
): Promise<boolean> {
  if (verifiedCache.has(txId)) return true;
  if (visited.has(txId)) return false;
  visited.add(txId);

  const t = await prisma.transaction.findUnique({
    where: { id: txId }
  });

  if (!t || t.status !== "SUCCESS") return false;
  
  if (t.type === "MINT" || t.type === "INTEREST") {
    verifiedCache.add(txId);
    return true;
  }

  // Legacy cut-off: any transaction created before 2026-06-07T00:00:00.000Z is automatically verified
  const cutoff = new Date("2026-06-07T00:00:00.000Z");
  if (t.createdAt < cutoff) {
    verifiedCache.add(txId);
    return true;
  }

  if (!t.metadata) return false;
  try {
    const meta = JSON.parse(t.metadata);
    const parents = meta.parents;
    if (!parents || !Array.isArray(parents) || parents.length === 0) {
      return false;
    }
    for (const parentId of parents) {
      const parentVerified = await isTransactionVerified(parentId, tx, visited);
      if (!parentVerified) return false;
    }
    verifiedCache.add(txId);
    return true;
  } catch (err) {
    return false;
  }
}

export async function getUserVerifiableBalance(
  username: string,
  currency: string,
  tx: any
): Promise<number> {
  if (username === "SYSTEM_MINT" || username === "CENTRAL_RESERVE") {
    const user = await tx.user.findUnique({
      where: { username }
    });
    if (!user) return 0;
    return currency === "USD" ? Number(user.balanceUSD) : Number(user.balance);
  }

  const incoming = await prisma.transaction.findMany({
    where: {
      receiverUsername: username,
      currency: currency,
      status: "SUCCESS"
    }
  });

  let totalIncoming = 0;
  for (const t of incoming) {
    const verified = await isTransactionVerified(t.id, tx);
    if (verified) {
      totalIncoming += Number(t.amount);
    }
  }

  const outgoing = await prisma.transaction.findMany({
    where: {
      senderUsername: username,
      currency: currency,
      status: "SUCCESS"
    }
  });

  let totalOutgoing = 0;
  for (const t of outgoing) {
    totalOutgoing += Number(t.amount) + Number(t.fee);
  }

  return Math.max(0, totalIncoming - totalOutgoing);
}

export async function getUserVerifiableSavingsBalance(
  username: string,
  currency: string,
  tx: any
): Promise<number> {
  if (username === "SYSTEM_MINT" || username === "CENTRAL_RESERVE") {
    const user = await tx.user.findUnique({
      where: { username }
    });
    if (!user) return 0;
    return currency === "USD" ? Number(user.savingsUSD) : Number(user.savings);
  }

  const deposits = await prisma.transaction.findMany({
    where: {
      senderUsername: username,
      type: "SAVINGS_DEPOSIT",
      currency: currency,
      status: "SUCCESS"
    }
  });

  let totalDeposited = 0;
  for (const t of deposits) {
    const verified = await isTransactionVerified(t.id, tx);
    if (verified) {
      totalDeposited += Number(t.amount);
    }
  }

  const withdraws = await prisma.transaction.findMany({
    where: {
      senderUsername: username,
      type: "SAVINGS_WITHDRAW",
      currency: currency,
      status: "SUCCESS"
    }
  });

  let totalWithdrawn = 0;
  for (const t of withdraws) {
    const verified = await isTransactionVerified(t.id, tx);
    if (verified) {
      totalWithdrawn += Number(t.amount);
    }
  }

  return Math.max(0, totalDeposited - totalWithdrawn);
}

export async function findParentTransactions(
  username: string,
  amount: number,
  currency: string,
  tx: any
): Promise<string[]> {
  if (username === "SYSTEM_MINT" || username === "CENTRAL_RESERVE") {
    return [];
  }

  const incoming = await tx.transaction.findMany({
    where: {
      receiverUsername: username,
      currency: currency,
      status: "SUCCESS",
    },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  let sum = 0;
  const parentIds: string[] = [];
  for (const t of incoming) {
    sum += Number(t.amount);
    parentIds.push(t.id);
    if (sum >= amount) break;
  }
  return parentIds;
}

export function checkUserRestriction(user: any, action: string): { restricted: boolean; message: string } {
  if (!user) return { restricted: false, message: "" };
  if (!user.restrictions) return { restricted: false, message: "" };

  const list = user.restrictions.split(",").map((s: string) => s.trim().toLowerCase());
  if (list.includes(action.toLowerCase())) {
    // Generic but helpful message
    const formattedAction = action.replace("_", " ").toUpperCase();
    return {
      restricted: true,
      message: `Operation declined: This account is currently restricted from ${formattedAction.includes("KES") || formattedAction.includes("USD") ? formattedAction : formattedAction + " operations"}. Please contact support for assistance.`
    };
  }
  return { restricted: false, message: "" };
}
