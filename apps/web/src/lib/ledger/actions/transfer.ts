import { prisma } from "../../prisma";
import { Decimal } from "@prisma/client/runtime/library";
import { LedgerResult } from "../types";
import {
  generateRef,
  calculateFee,
  ensureCentralReserveExists,
  getUserUnfrozenBalance,
  findParentTransactions,
  triggerRealtimeNotification,
  checkUserRestriction,
} from "../safety";

export async function sendMoney(
  senderUsername: string,
  receiverUsername: string,
  amount: number,
  note: string = "",
  currency: "KES" | "USD" = "KES"
): Promise<LedgerResult> {
  const txid = crypto.randomUUID();

  if (amount <= 0) {
    return { success: false, message: "Transfer amount must be greater than zero", txid };
  }

  try {
    const result = await prisma.$transaction(async (tx: any) => {
      // 1. Resolve Till Number if receiverUsername is 8 digits
      let targetReceiver = receiverUsername.replace("@", "").trim();
      let isReceiverBusiness = false;

      if (/^\d{8}$/.test(targetReceiver)) {
        const business = await tx.businessProfile.findUnique({
          where: { tillNumber: targetReceiver },
          include: { user: true }
        });
        if (!business) {
          return { success: false, message: `Till Number ${targetReceiver} not found`, txid };
        }
        targetReceiver = business.user.username;
        isReceiverBusiness = true;
      } else {
        // Check if receiver is merchant
        const business = await tx.businessProfile.findFirst({
          where: { user: { username: targetReceiver } }
        });
        if (business) {
          isReceiverBusiness = true;
        }
      }

      if (senderUsername === targetReceiver) {
        return { success: false, message: "Cannot send money to yourself", txid };
      }

      // Check if sender is merchant
      let isSenderBusiness = false;
      const senderBusiness = await tx.businessProfile.findFirst({
        where: { user: { username: senderUsername } }
      });
      if (senderBusiness) {
        isSenderBusiness = true;
      }

      // Determine Transaction Type
      let txType: "TRANSFER" | "PAYMENT" | "PAYOUT" = "TRANSFER";
      if (isReceiverBusiness) {
        txType = "PAYMENT";
      } else if (isSenderBusiness) {
        txType = "PAYOUT";
      }

      // 2. Fetch business fee setting or default to 1.5%
      let feePercent = 1.5;
      try {
        const setting = await tx.systemSetting.findUnique({
          where: { key: "business_fee_percentage" }
        });
        if (setting) {
          feePercent = parseFloat(setting.value);
        }
      } catch (err) {
        // Table or key might not exist yet
      }

      // Calculate fee based on rules: free for TRANSFER, percentage for PAYMENT/PAYOUT
      let fee = 0;
      if (txType !== "TRANSFER") {
        fee = amount * (feePercent / 100);
      }

      const reserve = await ensureCentralReserveExists(tx);
      const sender = await tx.user.findUnique({
        where: { username: senderUsername }
      });

      if (!sender) {
        return { success: false, message: "Sender account not found", txid };
      }

      if (sender.isSuspended) {
        return { success: false, message: "Your account has been suspended", txid };
      }

      const senderRestriction = checkUserRestriction(sender, `send_${currency.toLowerCase()}`);
      if (senderRestriction.restricted) {
        return { success: false, message: senderRestriction.message, txid };
      }

      const receiver = await tx.user.findUnique({
        where: { username: targetReceiver }
      });

      if (!receiver) {
        return { success: false, message: `Receiver @${targetReceiver} not found`, txid };
      }

      if (receiver.isSuspended) {
        return { success: false, message: "Receiver account is suspended", txid };
      }

      const receiverRestriction = checkUserRestriction(receiver, `receive_${currency.toLowerCase()}`);
      if (receiverRestriction.restricted) {
        return { success: false, message: receiverRestriction.message, txid };
      }

      const balanceField = currency === "USD" ? "balanceUSD" : "balance";
      const totalDeduction = amount + fee;

      const unfrozenDetails = await getUserUnfrozenBalance(senderUsername, currency, tx);
      const senderAvailable = unfrozenDetails.unfrozen + (currency === "KES" ? sender.overdraftLimit.toNumber() : 0);

      if (senderAvailable < totalDeduction) {
        return {
          success: false,
          message: `Transaction declined: A security hold is active on recently received funds. Available unfrozen balance: ${unfrozenDetails.unfrozen.toFixed(2)} ${currency} (Requires ${totalDeduction.toFixed(2)} ${currency} including transaction fee).`,
          txid
        };
      }

      const refNumber = generateRef();
      const parents = await findParentTransactions(senderUsername, totalDeduction, currency, tx);

      const updatedSender = await tx.user.update({
        where: { username: senderUsername },
        data: { [balanceField]: { decrement: new Decimal(totalDeduction) } }
      });

      const updatedReceiver = await tx.user.update({
        where: { username: targetReceiver },
        data: { [balanceField]: { increment: new Decimal(amount) } }
      });

      const updatedReserve = await tx.user.update({
        where: { username: "CENTRAL_RESERVE" },
        data: { [balanceField]: { increment: new Decimal(fee) } }
      });

      const transaction = await tx.transaction.create({
        data: {
          id: txid,
          refNumber,
          type: txType,
          senderUsername,
          receiverUsername: targetReceiver,
          amount: new Decimal(amount),
          fee: new Decimal(fee),
          currency,
          status: "SUCCESS",
          note,
          metadata: JSON.stringify({
            sender_new_balance: updatedSender[balanceField].toString(),
            receiver_new_balance: updatedReceiver[balanceField].toString(),
            reserve_new_balance: updatedReserve[balanceField].toString(),
            parents
          })
        }
      });

      return {
        success: true,
        message: `Sent ${amount.toFixed(2)} ${currency} to @${targetReceiver} (Fee: ${fee.toFixed(2)} ${currency})`,
        txid,
        refNumber,
        transaction
      };
    }, { timeout: 25000 });

    if (result.success && result.transaction) {
      triggerRealtimeNotification(result.transaction.type, result.transaction, "SUCCESS");
    }
    return result as any;
  } catch (error: any) {
    return { success: false, message: error.message || "Database transaction error", txid };
  }
}
