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

export async function cashOut(
  username: string, 
  amount: number, 
  isInstant: boolean, 
  currency: "KES" | "USD" = "KES"
): Promise<LedgerResult> {
  const txid = crypto.randomUUID();
  const fee = isInstant ? amount * 0.015 : 0;
  const totalDeduction = amount + fee;

  if (amount <= 0) {
    return { success: false, message: "Cash out amount must be greater than zero", txid };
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
        return { success: false, message: "Account is suspended", txid };
      }

      const balanceField = currency === "USD" ? "balanceUSD" : "balance";

      const unfrozenDetails = await getUserUnfrozenBalance(username, currency, tx);
      const available = unfrozenDetails.unfrozen + (currency === "KES" ? user.overdraftLimit.toNumber() : 0);
      if (available < totalDeduction) {
        return {
          success: false,
          message: `Transaction declined: A security hold is active on recently received funds. Available unfrozen balance: ${unfrozenDetails.unfrozen.toFixed(2)} ${currency}.`,
          txid
        };
      }

      const refNumber = generateRef();
      const parents = await findParentTransactions(username, totalDeduction, currency, tx);

      const updatedUser = await tx.user.update({
        where: { username },
        data: { [balanceField]: { decrement: new Decimal(totalDeduction) } }
      });

      const updatedReserve = await tx.user.update({
        where: { username: "CENTRAL_RESERVE" },
        data: { [balanceField]: { increment: new Decimal(fee) } }
      });

      const transaction = await tx.transaction.create({
        data: {
          id: txid,
          refNumber,
          type: "CASH_OUT",
          senderUsername: username,
          receiverUsername: "EXTERNAL_BANK",
          amount: new Decimal(amount),
          fee: new Decimal(fee),
          currency,
          status: "SUCCESS",
          note: `Cash out to bank ${isInstant ? "(Instant)" : "(Standard)"} in ${currency}`,
          metadata: JSON.stringify({
            user_new_balance: updatedUser[balanceField].toString(),
            reserve_new_balance: updatedReserve[balanceField].toString(),
            parents
          })
        }
      });

      return {
        success: true,
        message: `Withdrew ${amount.toFixed(2)} ${currency} to bank (Fee: ${fee.toFixed(2)} ${currency})`,
        txid,
        refNumber,
        transaction
      };
    });

    if (result.success && result.transaction) {
      triggerRealtimeNotification("CASH_OUT", result.transaction, "SUCCESS");
    }
    return result;
  } catch (error: any) {
    return { success: false, message: error.message || "Database transaction error", txid };
  }
}
