import { prisma } from "../../prisma";
import { triggerRealtimeNotification } from "../safety";

export async function toggleFreezeTransaction(txid: string, isFrozen: boolean): Promise<{ success: boolean; message: string }> {
  try {
    const result = await prisma.$transaction(async (tx: any) => {
      const transaction = await tx.transaction.findUnique({
        where: { id: txid }
      });

      if (!transaction) {
        return { success: false, message: "Transaction not found" };
      }

      let metadata: any = {};
      if (transaction.metadata) {
        try {
          metadata = JSON.parse(transaction.metadata);
        } catch (e) {
          // ignore
        }
      }

      metadata.frozen = isFrozen;

      const updated = await tx.transaction.update({
        where: { id: txid },
        data: {
          metadata: JSON.stringify(metadata)
        }
      });

      return {
        success: true,
        message: `Transaction ${transaction.refNumber || txid} successfully ${isFrozen ? "frozen" : "unfrozen"}`,
        transaction: updated
      };
    });

    if (result.success && result.transaction) {
      triggerRealtimeNotification("FREEZE_UPDATE", result.transaction, "SUCCESS");
    }
    return result;
  } catch (err: any) {
    return { success: false, message: err.message || "Failed to update freeze status" };
  }
}
