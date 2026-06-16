import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role, WorkOrderStatus } from "@prisma/client";

// GET /api/v1/analytics/mttr (ADMIN only)
export async function GET(req: Request) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.role !== Role.ADMIN) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
    twelveMonthsAgo.setDate(1);
    twelveMonthsAgo.setHours(0, 0, 0, 0);

    const resolvedWOs = await prisma.workOrder.findMany({
      where: {
        status: { in: [WorkOrderStatus.COMPLETED, WorkOrderStatus.CLOSED] },
        startedAt: { not: null },
        completedAt: {
          not: null,
          gte: twelveMonthsAgo,
        },
      },
      select: {
        startedAt: true,
        completedAt: true,
      },
    });

    const monthlyMTTR: any[] = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date(twelveMonthsAgo);
      d.setMonth(d.getMonth() + i);
      const key = d.toLocaleString("id-ID", { month: "short", year: "2-digit" });
      monthlyMTTR.push({
        name: key,
        totalDuration: 0,
        count: 0,
        mttr: 0, // Average MTTR in minutes
      });
    }

    resolvedWOs.forEach((wo) => {
      const key = wo.completedAt!.toLocaleString("id-ID", { month: "short", year: "2-digit" });
      const monthObj = monthlyMTTR.find((m) => m.name === key);
      if (monthObj) {
        const diffMs = wo.completedAt!.getTime() - wo.startedAt!.getTime();
        monthObj.totalDuration += Math.floor(diffMs / (60 * 1000));
        monthObj.count++;
      }
    });

    monthlyMTTR.forEach((m) => {
      m.mttr = m.count > 0 ? Math.round(m.totalDuration / m.count) : 0;
    });

    return NextResponse.json(monthlyMTTR);
  } catch (error: any) {
    console.error("Failed to generate MTTR analytics:", error);
    return NextResponse.json(
      { error: "Failed to generate MTTR analytics" },
      { status: 500 }
    );
  }
}
