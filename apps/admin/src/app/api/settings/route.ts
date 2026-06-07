import { NextResponse } from "next/server";
import { prisma } from "../../../../../web/src/lib/prisma";
import { checkAdminAuth } from "../../../lib/auth-check";

export async function GET() {
  const admin = await checkAdminAuth();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: "business_fee_percentage" }
    });
    
    return NextResponse.json({
      success: true,
      businessFeePercentage: setting ? parseFloat(setting.value) : 1.5
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const admin = await checkAdminAuth();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { businessFeePercentage } = body;

    const valueNum = parseFloat(businessFeePercentage);
    if (isNaN(valueNum) || valueNum < 0) {
      return NextResponse.json({ error: "Invalid percentage value" }, { status: 400 });
    }

    await prisma.systemSetting.upsert({
      where: { key: "business_fee_percentage" },
      update: { value: valueNum.toString() },
      create: { key: "business_fee_percentage", value: valueNum.toString() }
    });

    return NextResponse.json({
      success: true,
      businessFeePercentage: valueNum
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
