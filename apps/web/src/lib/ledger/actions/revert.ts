import { prisma } from "../../prisma";
import { Decimal } from "@prisma/client/runtime/library";
import { LedgerResult } from "../types";
import { getUserUnfrozenBalance, triggerRealtimeNotification } from "../safety";

export async function revertTransaction(txid: string, adminUsername: string = "admin"): Promise<LedgerResult> {
  const revertTxId = crypto.randomUUID();
  try {
    const result = await prisma.$transaction(async (tx: any) => {
      const original = await tx.transaction.findUnique({
        where: { id: txid }
      });

      if (!original) {
        return { success: false, message: "Transaction not found", txid: revertTxId };
      }

      if (original.status !== "SUCCESS") {
        return { success: false, message: "Only successful transactions can be reverted", txid: revertTxId };
      }

      if (original.type === "REVERT") {
        return { success: false, message: "Cannot revert a revert transaction", txid: revertTxId };
      }

      let meta: any = {};
      if (original.metadata) {
        try {
          meta = JSON.parse(original.metadata);
        } catch (e) {
          // ignore
        }
      }

      if (meta.reverted === true) {
        return { success: false, message: "Transaction has already been reverted", txid: revertTxId };
      }

      const amount = Number(original.amount);
      const currency = original.currency;
      const sender = original.senderUsername;
      const receiver = original.receiverUsername;

      const receiverUnfrozen = await getUserUnfrozenBalance(receiver, currency, tx);
      if (receiverUnfrozen.unfrozen < amount) {
        return {
          success: false,
          message: `Cannot revert transaction: Receiver @${receiver} has insufficient unfrozen balance (${receiverUnfrozen.unfrozen.toFixed(2)} ${currency} available)`,
          txid: revertTxId
        };
      }

      const balanceField = currency === "USD" ? "balanceUSD" : "balance";

      await tx.user.update({
        where: { username: receiver },
        data: { [balanceField]: { decrement: new Decimal(amount) } }
      });

      await tx.user.update({
        where: { username: sender },
        data: { [balanceField]: { increment: new Decimal(amount) } }
      });

      meta.reverted = true;
      meta.revertTxId = revertTxId;
      await tx.transaction.update({
        where: { id: txid },
        data: { metadata: JSON.stringify(meta) }
      });

      const refNumber = "REV-" + (original.refNumber?.replace("REF-", "") || Math.random().toString(36).substring(7).toUpperCase());

      const revertTransaction = await tx.transaction.create({
        data: {
          id: revertTxId,
          refNumber,
          type: "REVERT",
          senderUsername: receiver,
          receiverUsername: sender,
          amount: new Decimal(amount),
          fee: new Decimal(0),
          currency,
          status: "SUCCESS",
          note: `Reverted transaction ${original.refNumber} by ${adminUsername}`,
          metadata: JSON.stringify({
            originalTxId: txid,
            parents: [txid]
          })
        }
      });

      return {
        success: true,
        message: `Successfully reverted transaction ${original.refNumber}`,
        txid: revertTxId,
        refNumber,
        transaction: revertTransaction
      };
    });

    if (result.success && result.transaction) {
      triggerRealtimeNotification("REVERT", result.transaction, "SUCCESS");
    }
    return result;
  } catch (err: any) {
    return { success: false, message: err.message || "Failed to revert transaction", txid: revertTxId };
  }
}
