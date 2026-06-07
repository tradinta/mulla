import { prisma } from "../../prisma";
import { Decimal } from "@prisma/client/runtime/library";
import { LedgerResult } from "../types";
import {
  generateRef,
  ensureCentralReserveExists,
  getUserUnfrozenBalance,
  findParentTransactions,
  triggerRealtimeNotification,
} from "../safety";

export async function debitUser(
  senderUsername: string,
  amount: number,
  note: string = "Debited by admin",
  currency: "KES" | "USD" = "KES"
): Promise<LedgerResult> {
  const txid = crypto.randomUUID();

  if (amount <= 0) {
    return { success: false, message: "Amount must be greater than zero", txid };
  }

  try {
    const result = await prisma.$transaction(async (tx: any) => {
      await ensureCentralReserveExists(tx);
      const sender = await tx.user.findUnique({
        where: { username: senderUsername }
      });

      if (!sender) {
        return { success: false, message: `User @${senderUsername} not found`, txid };
      }

      if (sender.isSuspended) {
        return { success: false, message: "Sender account is suspended", txid };
      }

      const balanceField = currency === "USD" ? "balanceUSD" : "balance";

      const unfrozenDetails = await getUserUnfrozenBalance(senderUsername, currency, tx);
      const availableFunds = unfrozenDetails.unfrozen + (currency === "KES" ? sender.overdraftLimit.toNumber() : 0);
      if (availableFunds < amount) {
        return {
          success: false,
          message: `Transaction declined: A security hold is active on recently received funds. Available unfrozen balance: ${unfrozenDetails.unfrozen.toFixed(2)} ${currency}.`,
          txid
        };
      }

      const refNumber = generateRef();
      const parents = await findParentTransactions(senderUsername, amount, currency, tx);

      const updatedSender = await tx.user.update({
        where: { username: senderUsername },
        data: { [balanceField]: { decrement: new Decimal(amount) } }
      });

      const updatedReserve = await tx.user.update({
        where: { username: "CENTRAL_RESERVE" },
        data: { [balanceField]: { increment: new Decimal(amount) } }
      });

      const transaction = await tx.transaction.create({
        data: {
          id: txid,
          refNumber,
          type: "DEBIT",
          senderUsername,
          receiverUsername: "CENTRAL_RESERVE",
          amount: new Decimal(amount),
          fee: new Decimal(0),
          currency,
          status: "SUCCESS",
          note,
          metadata: JSON.stringify({
            sender_new_balance: updatedSender[balanceField].toString(),
            reserve_new_balance: updatedReserve[balanceField].toString(),
            parents
          })
        }
      });

      return {
        success: true,
        message: `Debited ${amount.toFixed(2)} ${currency} from @${senderUsername}`,
        txid,
        refNumber,
        transaction
      };
    }, { timeout: 25000 });

    if (result.success && result.transaction) {
      triggerRealtimeNotification("DEBIT", result.transaction, "SUCCESS");
    }
    return result;
  } catch (error: any) {
    return { success: false, message: error.message || "Database transaction error", txid };
  }
}
