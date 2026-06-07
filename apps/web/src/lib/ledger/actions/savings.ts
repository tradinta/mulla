import { prisma } from "../../prisma";
import { Decimal } from "@prisma/client/runtime/library";
import { LedgerResult } from "../types";
import {
  generateRef,
  getUserUnfrozenBalance,
  findParentTransactions,
  triggerRealtimeNotification,
  checkUserRestriction,
  getUserVerifiableSavingsBalance,
} from "../safety";

export async function depositToSavings(
  username: string, 
  amount: number, 
  currency: "KES" | "USD" = "KES"
): Promise<LedgerResult> {
  const txid = crypto.randomUUID();

  if (amount <= 0) {
    return { success: false, message: "Deposit amount must be greater than zero", txid };
  }

  try {
    const result = await prisma.$transaction(async (tx: any) => {
      const user = await tx.user.findUnique({
        where: { username }
      });

      if (!user) {
        return { success: false, message: "User not found", txid };
      }

      if (user.isSuspended) {
        return { success: false, message: "Account is suspended", txid };
      }

      const saveRestriction = checkUserRestriction(user, `save_${currency.toLowerCase()}`);
      if (saveRestriction.restricted) {
        return { success: false, message: saveRestriction.message, txid };
      }

      const balanceField = currency === "USD" ? "balanceUSD" : "balance";
      const savingsField = currency === "USD" ? "savingsUSD" : "savings";

      const unfrozenDetails = await getUserUnfrozenBalance(username, currency, tx);
      const available = unfrozenDetails.unfrozen + (currency === "KES" ? user.overdraftLimit.toNumber() : 0);
      if (available < amount) {
        return {
          success: false,
          message: `Transaction declined: A security hold is active on recently received funds. Available unfrozen balance: ${unfrozenDetails.unfrozen.toFixed(2)} ${currency}.`,
          txid
        };
      }

      const refNumber = generateRef();
      const parents = await findParentTransactions(username, amount, currency, tx);

      const updatedUser = await tx.user.update({
        where: { username },
        data: {
          [balanceField]: { decrement: new Decimal(amount) },
          [savingsField]: { increment: new Decimal(amount) }
        }
      });

      const transaction = await tx.transaction.create({
        data: {
          id: txid,
          refNumber,
          type: "SAVINGS_DEPOSIT",
          senderUsername: username,
          receiverUsername: username,
          amount: new Decimal(amount),
          fee: new Decimal(0),
          currency,
          status: "SUCCESS",
          note: `Deposited to savings wallet (${currency})`,
          metadata: JSON.stringify({
            previous_balance: user[balanceField].toString(),
            new_balance: updatedUser[balanceField].toString(),
            parents
          })
        }
      });

      return {
        success: true,
        message: `Deposited ${amount.toFixed(2)} ${currency} to savings`,
        txid,
        refNumber,
        transaction
      };
    }, { timeout: 25000 });

    if (result.success && result.transaction) {
      triggerRealtimeNotification("SAVINGS_DEPOSIT", result.transaction, "SUCCESS");
    }
    return result;
  } catch (error: any) {
    return { success: false, message: error.message || "Database transaction error", txid };
  }
}

export async function withdrawFromSavings(
  username: string, 
  amount: number, 
  currency: "KES" | "USD" = "KES"
): Promise<LedgerResult> {
  const txid = crypto.randomUUID();

  if (amount <= 0) {
    return { success: false, message: "Withdraw amount must be greater than zero", txid };
  }

  try {
    const result = await prisma.$transaction(async (tx: any) => {
      const user = await tx.user.findUnique({
        where: { username }
      });

      if (!user) {
        return { success: false, message: "User not found", txid };
      }

      if (user.isSuspended) {
        return { success: false, message: "Account is suspended", txid };
      }

      const withdrawRestriction = checkUserRestriction(user, `withdraw_${currency.toLowerCase()}`);
      if (withdrawRestriction.restricted) {
        return { success: false, message: withdrawRestriction.message, txid };
      }

      const balanceField = currency === "USD" ? "balanceUSD" : "balance";
      const savingsField = currency === "USD" ? "savingsUSD" : "savings";

      const dbSavings = user[savingsField].toNumber();
      const verifiableSavings = await getUserVerifiableSavingsBalance(username, currency, tx);
      const availableSavings = Math.min(dbSavings, verifiableSavings);

      if (availableSavings < amount) {
        return {
          success: false,
          message: `Transaction declined: A security hold is active on recently saved funds. Available unfrozen savings: ${availableSavings.toFixed(2)} ${currency}.`,
          txid
        };
      }

      const refNumber = generateRef();

      // Find matching SAVINGS_DEPOSIT transactions to use as lineage parents
      const lastDeposits = await tx.transaction.findMany({
        where: {
          senderUsername: username,
          type: "SAVINGS_DEPOSIT",
          currency: currency,
          status: "SUCCESS"
        },
        orderBy: { createdAt: "desc" },
        take: 5
      });
      const parents = lastDeposits.map((d: any) => d.id);

      const updatedUser = await tx.user.update({
        where: { username },
        data: {
          [savingsField]: { decrement: new Decimal(amount) },
          [balanceField]: { increment: new Decimal(amount) }
        }
      });

      const transaction = await tx.transaction.create({
        data: {
          id: txid,
          refNumber,
          type: "SAVINGS_WITHDRAW",
          senderUsername: username,
          receiverUsername: username,
          amount: new Decimal(amount),
          fee: new Decimal(0),
          currency,
          status: "SUCCESS",
          note: `Withdrew from savings wallet (${currency})`,
          metadata: JSON.stringify({
            previous_savings: user[savingsField].toString(),
            new_savings: updatedUser[savingsField].toString(),
            parents
          })
        }
      });

      return {
        success: true,
        message: `Withdrew ${amount.toFixed(2)} ${currency} from savings`,
        txid,
        refNumber,
        transaction
      };
    }, { timeout: 25000 });

    if (result.success && result.transaction) {
      triggerRealtimeNotification("SAVINGS_WITHDRAW", result.transaction, "SUCCESS");
    }
    return result;
  } catch (error: any) {
    return { success: false, message: error.message || "Database transaction error", txid };
  }
}
