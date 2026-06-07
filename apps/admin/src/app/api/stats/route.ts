import { NextResponse } from "next/server";
import { prisma } from "../../../../../web/src/lib/prisma";
import { checkAdminAuth } from "../../../lib/auth-check";

export async function GET() {
  const admin = await checkAdminAuth();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let reserve = await prisma.user.findUnique({
    where: { username: "CENTRAL_RESERVE" }
  });
  if (!reserve) {
    reserve = await prisma.user.create({
      data: {
        id: "central-reserve-uid",
        name: "Central Reserve",
        email: "reserve@mulla.internal",
        emailVerified: true,
        username: "CENTRAL_RESERVE",
        balance: 0,
        savings: 0,
        balanceUSD: 0,
        savingsUSD: 0,
        role: "system",
        createdAt: new Date(),
        updatedAt: new Date()
      }
    });
  }

  const totalTransactions = await prisma.transaction.count();
  
  // Mint sums by currency
  const mintsKES = await prisma.transaction.aggregate({
    where: { type: "MINT", status: "SUCCESS", currency: "KES" },
    _sum: { amount: true }
  });
  const mintsUSD = await prisma.transaction.aggregate({
    where: { type: "MINT", status: "SUCCESS", currency: "USD" },
    _sum: { amount: true }
  });

  // Fee sums by currency
  const feesKES = await prisma.transaction.aggregate({
    where: { status: "SUCCESS", currency: "KES" },
    _sum: { fee: true }
  });
  const feesUSD = await prisma.transaction.aggregate({
    where: { status: "SUCCESS", currency: "USD" },
    _sum: { fee: true }
  });

  const totalUsers = await prisma.user.count({
    where: { NOT: { username: "CENTRAL_RESERVE" } }
  });

  const balanceAggregation = await prisma.user.aggregate({
    where: { NOT: { username: "CENTRAL_RESERVE" } },
    _sum: {
      balance: true,
      savings: true,
      balanceUSD: true,
      savingsUSD: true
    }
  });

  return NextResponse.json({
    success: true,
    stats: {
      totalTransactions,
      totalUsers,
      totalMintedKES: mintsKES._sum.amount ? parseFloat(mintsKES._sum.amount.toString()) : 0,
      totalMintedUSD: mintsUSD._sum.amount ? parseFloat(mintsUSD._sum.amount.toString()) : 0,
      totalFeesKES: feesKES._sum.fee ? parseFloat(feesKES._sum.fee.toString()) : 0,
      totalFeesUSD: feesUSD._sum.fee ? parseFloat(feesUSD._sum.fee.toString()) : 0,
      centralReserveBalanceKES: parseFloat(reserve.balance.toString()),
      centralReserveBalanceUSD: parseFloat(reserve.balanceUSD.toString()),
      totalCirculatingKES: (balanceAggregation._sum.balance ? parseFloat(balanceAggregation._sum.balance.toString()) : 0) + 
                           (balanceAggregation._sum.savings ? parseFloat(balanceAggregation._sum.savings.toString()) : 0),
      totalCirculatingUSD: (balanceAggregation._sum.balanceUSD ? parseFloat(balanceAggregation._sum.balanceUSD.toString()) : 0) + 
                           (balanceAggregation._sum.savingsUSD ? parseFloat(balanceAggregation._sum.savingsUSD.toString()) : 0)
    }
  });
}
