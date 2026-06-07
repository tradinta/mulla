import { NextResponse } from "next/server";
import { prisma } from "../../../../../web/src/lib/prisma";
import { checkAdminAuth } from "../../../lib/auth-check";
import { Decimal } from "@prisma/client/runtime/library";

export async function GET() {
  const admin = await checkAdminAuth();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const users = await prisma.user.findMany({
      where: {
        NOT: { username: "CENTRAL_RESERVE" }
      },
      orderBy: { username: "asc" },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        balance: true,
        savings: true,
        balanceUSD: true,
        savingsUSD: true,
        role: true,
        isSuspended: true,
        restrictions: true,
        overdraftLimit: true,
        image: true,
        createdAt: true
      }
    });

    const parsedUsers = users.map(u => ({
      ...u,
      balance: parseFloat(u.balance.toString()),
      savings: parseFloat(u.savings.toString()),
      balanceUSD: parseFloat(u.balanceUSD.toString()),
      savingsUSD: parseFloat(u.savingsUSD.toString()),
      overdraftLimit: parseFloat(u.overdraftLimit.toString())
    }));

    return NextResponse.json({ success: true, users: parsedUsers });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to load users" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  console.log("[API/Users POST] Request received");
  const admin = await checkAdminAuth();
  console.log("[API/Users POST] checkAdminAuth result:", admin ? admin.username : "null");
  if (!admin) {
    console.log("[API/Users POST] Unauthorized access attempt");
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    console.log("[API/Users POST] Request body:", body);
    const { username, isSuspended, restrictions, overdraftLimit, role } = body;

    if (!username) {
      console.log("[API/Users POST] Missing username");
      return NextResponse.json({ error: "Username is required" }, { status: 400 });
    }

    const dataToUpdate: any = {};
    if (isSuspended !== undefined) dataToUpdate.isSuspended = !!isSuspended;
    if (restrictions !== undefined) dataToUpdate.restrictions = restrictions;
    if (overdraftLimit !== undefined) {
      const parsedLimit = parseFloat(overdraftLimit);
      if (isNaN(parsedLimit) || parsedLimit < 0) {
        return NextResponse.json({ error: "Overdraft limit must be a positive number" }, { status: 400 });
      }
      dataToUpdate.overdraftLimit = new Decimal(parsedLimit);
    }
    if (role !== undefined) dataToUpdate.role = role;

    const updatedUser = await prisma.user.update({
      where: { username },
      data: dataToUpdate
    });

    return NextResponse.json({
      success: true,
      message: `User @${username} updated successfully`,
      user: {
        ...updatedUser,
        balance: parseFloat(updatedUser.balance.toString()),
        savings: parseFloat(updatedUser.savings.toString()),
        balanceUSD: parseFloat(updatedUser.balanceUSD.toString()),
        savingsUSD: parseFloat(updatedUser.savingsUSD.toString()),
        overdraftLimit: parseFloat(updatedUser.overdraftLimit.toString())
      }
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update user" }, { status: 500 });
  }
}
