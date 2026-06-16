import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";

// GET /api/v1/analytics/monthly (ADMIN only)
export async function GET(req: Request) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.role !== Role.ADMIN) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // Determine boundary: 12 months ago starting on the first day
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
    twelveMonthsAgo.setDate(1);
    twelveMonthsAgo.setHours(0, 0, 0, 0);

    // Fetch work orders
    const wos = await prisma.workOrder.findMany({
      where: {
        createdAt: { gte: twelveMonthsAgo },
      },
      select: {
        createdAt: true,
      },
    });

    // Fetch PM schedules
    const pms = await prisma.pMSchedule.findMany({
      where: {
        scheduledDate: { gte: twelveMonthsAgo },
      },
      select: {
        scheduledDate: true,
        status: true,
      },
    });

    // Initialize 12 months array in order
    const monthlyData: any[] = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date(twelveMonthsAgo);
      d.setMonth(d.getMonth() + i);
      const key = d.toLocaleString("id-ID", { month: "short", year: "2-digit" });
      monthlyData.push({
        name: key,
        workOrders: 0,
        pmTotal: 0,
        pmCompleted: 0,
        pmCompletionRate: 0,
      });
    }

    // Populate work orders counts
    wos.forEach((wo) => {
      const key = wo.createdAt.toLocaleString("id-ID", { month: "short", year: "2-digit" });
      const monthObj = monthlyData.find((m) => m.name === key);
      if (monthObj) {
        monthObj.workOrders++;
      }
    });

    // Populate PM schedules counts
    pms.forEach((pm) => {
      const key = pm.scheduledDate.toLocaleString("id-ID", { month: "short", year: "2-digit" });
      const monthObj = monthlyData.find((m) => m.name === key);
      if (monthObj) {
        monthObj.pmTotal++;
        if (pm.status === "COMPLETED") {
          monthObj.pmCompleted++;
        }
      }
    });

    // Compute completion rate
    monthlyData.forEach((m) => {
      m.pmCompletionRate = m.pmTotal > 0 ? Math.round((m.pmCompleted / m.pmTotal) * 100) : 0;
    });

    return NextResponse.json(monthlyData);
  } catch (error: any) {
    console.error("Failed to generate monthly analytics:", error);
    return NextResponse.json(
      { error: "Failed to generate monthly analytics" },
      { status: 500 }
    );
  }
}
