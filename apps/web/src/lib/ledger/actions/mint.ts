import { prisma } from "../../prisma";
import { Decimal } from "@prisma/client/runtime/library";
import { LedgerResult } from "../types";
import { generateRef, ensureCentralReserveExists, triggerRealtimeNotification } from "../safety";

export async function mintCoins(
  amount: number,
  note: string = "Coins minted by admin",
  currency: "KES" | "USD" = "KES"
): Promise<LedgerResult> {
  const txid = crypto.randomUUID();

  if (amount <= 0) {
    return { success: false, message: "Mint amount must be greater than zero", txid };
  }

  try {
    const result = await prisma.$transaction(async (tx: any) => {
      const reserve = await ensureCentralReserveExists(tx);
      const refNumber = generateRef();

      const balanceField = currency === "USD" ? "balanceUSD" : "balance";

      const updatedReserve = await tx.user.update({
        where: { username: "CENTRAL_RESERVE" },
        data: {
          [balanceField]: { increment: new Decimal(amount) }
        }
      });

      const transaction = await tx.transaction.create({
        data: {
          id: txid,
          refNumber,
          type: "MINT",
          senderUsername: "SYSTEM_MINT",
          receiverUsername: "CENTRAL_RESERVE",
          amount: new Decimal(amount),
          fee: new Decimal(0),
          currency,
          status: "SUCCESS",
          note,
          metadata: JSON.stringify({
            reserve_previous_balance: reserve[balanceField].toString(),
            reserve_new_balance: updatedReserve[balanceField].toString(),
            parents: []
          })
        }
      });

      return {
        success: true,
        message: `Successfully minted ${amount.toFixed(2)} ${currency} to Central Reserve`,
        txid,
        refNumber,
        transaction
      };
    });

    if (result.success && result.transaction) {
      triggerRealtimeNotification("MINT", result.transaction, "SUCCESS");
    }
    return result;
  } catch (error: any) {
    console.error("Minting error:", error);
    return { success: false, message: error.message || "Database transaction error", txid };
  }
}
