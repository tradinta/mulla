import { prisma } from "../../prisma";
import { Decimal } from "@prisma/client/runtime/library";
import { LedgerResult } from "../types";
import { generateRef, ensureCentralReserveExists, findParentTransactions, triggerRealtimeNotification } from "../safety";

export async function creditUser(
  receiverUsername: string,
  amount: number,
  note: string = "Credited by admin",
  currency: "KES" | "USD" = "KES"
): Promise<LedgerResult> {
  const txid = crypto.randomUUID();

  if (amount <= 0) {
    return { success: false, message: "Amount must be greater than zero", txid };
  }

  try {
    const result = await prisma.$transaction(async (tx: any) => {
      const reserve = await ensureCentralReserveExists(tx);
      const receiver = await tx.user.findUnique({
        where: { username: receiverUsername }
      });

      if (!receiver) {
        return { success: false, message: `User @${receiverUsername} not found`, txid };
      }

      if (receiver.isSuspended) {
        return { success: false, message: "Receiver account is suspended", txid };
      }

      const balanceField = currency === "USD" ? "balanceUSD" : "balance";
      const reserveBalance = reserve[balanceField].toNumber();

      if (reserveBalance < amount) {
        return { success: false, message: `Insufficient ${currency} in Central Reserve`, txid };
      }

      const refNumber = generateRef();
      const parents = await findParentTransactions("CENTRAL_RESERVE", amount, currency, tx);

      const updatedReserve = await tx.user.update({
        where: { username: "CENTRAL_RESERVE" },
        data: { [balanceField]: { decrement: new Decimal(amount) } }
      });

      const updatedReceiver = await tx.user.update({
        where: { username: receiverUsername },
        data: { [balanceField]: { increment: new Decimal(amount) } }
      });

      const transaction = await tx.transaction.create({
        data: {
          id: txid,
          refNumber,
          type: "CREDIT",
          senderUsername: "CENTRAL_RESERVE",
          receiverUsername,
          amount: new Decimal(amount),
          fee: new Decimal(0),
          currency,
          status: "SUCCESS",
          note,
          metadata: JSON.stringify({
            reserve_new_balance: updatedReserve[balanceField].toString(),
            receiver_new_balance: updatedReceiver[balanceField].toString(),
            parents
          })
        }
      });

      return {
        success: true,
        message: `Credited ${amount.toFixed(2)} ${currency} to @${receiverUsername}`,
        txid,
        refNumber,
        transaction
      };
    });

    if (result.success && result.transaction) {
      triggerRealtimeNotification("CREDIT", result.transaction, "SUCCESS");
    }
    return result;
  } catch (error: any) {
    return { success: false, message: error.message || "Database transaction error", txid };
  }
}
