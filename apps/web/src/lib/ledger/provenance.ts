import { prisma } from "../prisma";

export async function getTransactionLineageTree(txid: string): Promise<any> {
  const txRecord = await prisma.transaction.findUnique({
    where: { id: txid }
  });

  if (!txRecord) return null;

  const node: any = {
    id: txRecord.id,
    refNumber: txRecord.refNumber,
    type: txRecord.type,
    senderUsername: txRecord.senderUsername,
    receiverUsername: txRecord.receiverUsername,
    amount: Number(txRecord.amount),
    currency: txRecord.currency,
    createdAt: txRecord.createdAt.toISOString(),
    note: txRecord.note,
    parents: []
  };

  let parentIds: string[] = [];
  if (txRecord.metadata) {
    try {
      const meta = JSON.parse(txRecord.metadata);
      if (Array.isArray(meta.parents)) {
        parentIds = meta.parents;
      }
    } catch (e) {
      // ignore
    }
  }

  for (const parentId of parentIds) {
    const parentTree = await getTransactionLineageTree(parentId);
    if (parentTree) {
      node.parents.push(parentTree);
    }
  }

  return node;
}
