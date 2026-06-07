import { NextResponse } from "next/server";
import { prisma } from "../../../../../web/src/lib/prisma";
import { checkAdminAuth } from "../../../lib/auth-check";
import { getUserVerifiableBalance, getUserVerifiableSavingsBalance } from "../../../../../web/src/lib/ledger/safety";
import { Decimal } from "@prisma/client/runtime/library";

export async function POST() {
  const admin = await checkAdminAuth();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const users = await prisma.user.findMany({
      where: {
        NOT: { username: "CENTRAL_RESERVE" }
      }
    });

    const report: any[] = [];
    let totalHealed = 0;

    for (const user of users) {
      if (user.username === "SYSTEM_MINT") continue;

      // Calculate verifiable balances based on transaction history
      const verifiableKES = await getUserVerifiableBalance(user.username, "KES", prisma);
      const verifiableSavingsKES = await getUserVerifiableSavingsBalance(user.username, "KES", prisma);

      const verifiableUSD = await getUserVerifiableBalance(user.username, "USD", prisma);
      const verifiableSavingsUSD = await getUserVerifiableSavingsBalance(user.username, "USD", prisma);

      const dbKES = Number(user.balance);
      const dbSavingsKES = Number(user.savings);
      const dbUSD = Number(user.balanceUSD);
      const dbSavingsUSD = Number(user.savingsUSD);

      // Check if there is any mismatch between database fields and transaction lineage
      const needsHealing = 
        Math.abs(dbKES - verifiableKES) > 0.0001 ||
        Math.abs(dbSavingsKES - verifiableSavingsKES) > 0.0001 ||
        Math.abs(dbUSD - verifiableUSD) > 0.0001 ||
        Math.abs(dbSavingsUSD - verifiableSavingsUSD) > 0.0001;

      if (needsHealing) {
        // Correct the database columns to match the verifiable lineage records
        await prisma.user.update({
          where: { id: user.id },
          data: {
            balance: new Decimal(verifiableKES),
            savings: new Decimal(verifiableSavingsKES),
            balanceUSD: new Decimal(verifiableUSD),
            savingsUSD: new Decimal(verifiableSavingsUSD)
          }
        });

        report.push({
          username: user.username,
          kes: { before: dbKES, after: verifiableKES, diff: verifiableKES - dbKES },
          savingsKES: { before: dbSavingsKES, after: verifiableSavingsKES, diff: verifiableSavingsKES - dbSavingsKES },
          usd: { before: dbUSD, after: verifiableUSD, diff: verifiableUSD - dbUSD },
          savingsUSD: { before: dbSavingsUSD, after: verifiableSavingsUSD, diff: verifiableSavingsUSD - dbSavingsUSD }
        });
        totalHealed++;
      }
    }

    return NextResponse.json({
      success: true,
      message: `Reconciliation complete. Healed ${totalHealed} user accounts.`,
      report
    });
  } catch (error: any) {
    console.error("Reconciliation error:", error);
    return NextResponse.json({ error: error.message || "Failed to reconcile network balances" }, { status: 500 });
  }
}
