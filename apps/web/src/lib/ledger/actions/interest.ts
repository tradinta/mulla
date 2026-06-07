import { prisma } from "../../prisma";
import { Decimal } from "@prisma/client/runtime/library";
import { LedgerResult } from "../types";
import {
  generateRef,
  ensureCentralReserveExists,
  findParentTransactions,
  triggerRealtimeNotification,
} from "../safety";

export async function payoutSavingsInterest(
  username: string, 
  amount: number, 
  currency: "KES" | "USD" = "KES"
): Promise<LedgerResult> {
  const txid = crypto.randomUUID();

  if (amount <= 0) {
    return { success: false, message: "Interest amount must be positive", txid };
  }

  try {
    const result = await prisma.$transaction(async (tx: any) => {
      const reserve = await ensureCentralReserveExists(tx);
      const user = await tx.user.findUnique({
        where: { username }
      });

      if (!user) {
        return { success: false, message: "User not found", txid };
      }

      if (user.isSuspended) {
        return { success: false, message: "User is suspended", txid };
      }

      const balanceField = currency === "USD" ? "balanceUSD" : "balance";
      const reserveBalance = reserve[balanceField].toNumber();

      if (reserveBalance < amount) {
        return { success: false, message: `Insufficient ${currency} funds in Central Reserve for interest payout`, txid };
      }

      const refNumber = generateRef();
      const parents = await findParentTransactions("CENTRAL_RESERVE", amount, currency, tx);

      const updatedReserve = await tx.user.update({
        where: { username: "CENTRAL_RESERVE" },
        data: { [balanceField]: { decrement: new Decimal(amount) } }
      });

      const updatedUser = await tx.user.update({
        where: { username: username },
        data: { [balanceField]: { increment: new Decimal(amount) } }
      });

      const transaction = await tx.transaction.create({
        data: {
          id: txid,
          refNumber,
          type: "INTEREST",
          senderUsername: "CENTRAL_RESERVE",
          receiverUsername: username,
          amount: new Decimal(amount),
          fee: new Decimal(0),
          currency,
          status: "SUCCESS",
          note: `Interest payout on savings (${currency})`,
          metadata: JSON.stringify({
            reserve_new_balance: updatedReserve[balanceField].toString(),
            user_new_balance: updatedUser[balanceField].toString(),
            parents
          })
        }
      });

      return {
        success: true,
        message: `Paid ${amount.toFixed(2)} ${currency} interest to @${username}`,
        txid,
        refNumber,
        transaction
      };
    });

    if (result.success && result.transaction) {
      triggerRealtimeNotification("INTEREST", result.transaction, "SUCCESS");
    }
    return result;
  } catch (error: any) {
    return { success: false, message: error.message || "Database transaction error", txid };
  }
}
