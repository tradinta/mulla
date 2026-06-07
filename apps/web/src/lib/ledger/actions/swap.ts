import { prisma } from "../../prisma";
import { Decimal } from "@prisma/client/runtime/library";
import { LedgerResult } from "../types";
import {
  generateRef,
  ensureCentralReserveExists,
  getUserUnfrozenBalance,
  findParentTransactions,
  triggerRealtimeNotification,
  checkUserRestriction,
} from "../safety";

export async function swapCurrencies(
  username: string,
  fromCurrency: "KES" | "USD",
  toCurrency: "KES" | "USD",
  fromAmount: number,
  rate: number
): Promise<LedgerResult> {
  const txid = crypto.randomUUID();
  const toAmount = fromAmount * rate;

  if (fromAmount <= 0) {
    return { success: false, message: "Swap amount must be greater than zero", txid };
  }

  if (fromCurrency === toCurrency) {
    return { success: false, message: "Cannot swap same currency", txid };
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

      const convertRestriction = checkUserRestriction(user, `convert_${fromCurrency.toLowerCase()}`);
      if (convertRestriction.restricted) {
        return { success: false, message: convertRestriction.message, txid };
      }

      const fromField = fromCurrency === "USD" ? "balanceUSD" : "balance";
      const toField = toCurrency === "USD" ? "balanceUSD" : "balance";

      const unfrozenDetails = await getUserUnfrozenBalance(username, fromCurrency, tx);
      const available = unfrozenDetails.unfrozen + (fromCurrency === "KES" ? user.overdraftLimit.toNumber() : 0);
      if (available < fromAmount) {
        return {
          success: false,
          message: `Transaction declined: A security hold is active on recently received funds. Available unfrozen balance: ${unfrozenDetails.unfrozen.toFixed(2)} ${fromCurrency}.`,
          txid
        };
      }

      const reserveAvailable = reserve[toField].toNumber();
      if (reserveAvailable < toAmount) {
        return { 
          success: false, 
          message: `Insufficient ${toCurrency} reserves in Central Reserve to cover exchange (Vault holds ${reserveAvailable.toFixed(2)} ${toCurrency})`, 
          txid 
        };
      }

      const refNumber = generateRef();
      const parents = await findParentTransactions(username, fromAmount, fromCurrency, tx);

      const updatedUser = await tx.user.update({
        where: { username },
        data: {
          [fromField]: { decrement: new Decimal(fromAmount) },
          [toField]: { increment: new Decimal(toAmount) }
        }
      });

      const updatedReserve = await tx.user.update({
        where: { username: "CENTRAL_RESERVE" },
        data: {
          [fromField]: { increment: new Decimal(fromAmount) },
          [toField]: { decrement: new Decimal(toAmount) }
        }
      });

      const transaction = await tx.transaction.create({
        data: {
          id: txid,
          refNumber,
          type: "SWAP",
          senderUsername: username,
          receiverUsername: username,
          amount: new Decimal(fromAmount),
          fee: new Decimal(0),
          currency: fromCurrency,
          status: "SUCCESS",
          note: `Swapped ${fromAmount.toFixed(2)} ${fromCurrency} to ${toAmount.toFixed(2)} ${toCurrency} @ rate ${rate}`,
          metadata: JSON.stringify({
            from_currency: fromCurrency,
            to_currency: toCurrency,
            from_amount: fromAmount,
            to_amount: toAmount,
            exchange_rate: rate,
            user_new_from_balance: updatedUser[fromField].toString(),
            user_new_to_balance: updatedUser[toField].toString(),
            reserve_new_from_balance: updatedReserve[fromField].toString(),
            reserve_new_to_balance: updatedReserve[toField].toString(),
            parents
          })
        }
      });

      return {
        success: true,
        message: `Swapped ${fromAmount.toFixed(2)} ${fromCurrency} to ${toAmount.toFixed(2)} ${toCurrency}`,
        txid,
        refNumber,
        transaction
      };
    }, { timeout: 25000 });

    if (result.success && result.transaction) {
      triggerRealtimeNotification("SWAP", result.transaction, "SUCCESS");
    }
    return result;
  } catch (error: any) {
    return { success: false, message: error.message || "Database transaction error", txid };
  }
}
