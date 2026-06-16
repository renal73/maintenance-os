import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role, WorkOrderStatus } from "@prisma/client";

// GET /api/v1/analytics/overview (ADMIN only)
export async function GET(req: Request) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.role !== Role.ADMIN) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const now = new Date();

    // 1. Total WO Aktif (not completed or closed)
    const activeCount = await prisma.workOrder.count({
      where: {
        status: {
          notIn: [WorkOrderStatus.COMPLETED, WorkOrderStatus.CLOSED],
        },
      },
    });

    // 2. Overdue WOs (active and past estimated duration limit)
    const activeWOs = await prisma.workOrder.findMany({
      where: {
        status: {
          notIn: [WorkOrderStatus.COMPLETED, WorkOrderStatus.CLOSED],
        },
        estimatedDuration: { not: null },
      },
      select: {
        createdAt: true,
        estimatedDuration: true,
      },
    });

    const overdueCount = activeWOs.filter((wo) => {
      if (!wo.estimatedDuration) return false;
      const dueDate = new Date(wo.createdAt.getTime() + wo.estimatedDuration * 60 * 1000);
      return dueDate < now;
    }).length;

    // 3. MTTR (Mean Time to Resolution)
    const resolvedWOs = await prisma.workOrder.findMany({
      where: {
        status: { in: [WorkOrderStatus.COMPLETED, WorkOrderStatus.CLOSED] },
        startedAt: { not: null },
        completedAt: { not: null },
      },
      select: {
        startedAt: true,
        completedAt: true,
      },
    });

    let totalDurationMinutes = 0;
    resolvedWOs.forEach((wo) => {
      const diffMs = wo.completedAt!.getTime() - wo.startedAt!.getTime();
      totalDurationMinutes += Math.floor(diffMs / (60 * 1000));
    });

    const avgMTTR = resolvedWOs.length > 0 ? Math.round(totalDurationMinutes / resolvedWOs.length) : 0;

    // 4. Completion Rate
    const totalWOs = await prisma.workOrder.count();
    const completedCount = await prisma.workOrder.count({
      where: {
        status: { in: [WorkOrderStatus.COMPLETED, WorkOrderStatus.CLOSED] },
      },
    });

    const completionRate = totalWOs > 0 ? Math.round((completedCount / totalWOs) * 100) : 0;

    return NextResponse.json({
      activeCount,
      overdueCount,
      avgMTTR, // in minutes
      completionRate, // in percentage
      totalCount: totalWOs,
    });
  } catch (error: any) {
    console.error("Failed to generate overview analytics:", error);
    return NextResponse.json(
      { error: "Failed to generate overview analytics" },
      { status: 500 }
    );
  }
}
