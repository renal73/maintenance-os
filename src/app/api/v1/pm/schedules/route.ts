import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role, PMScheduleStatus } from "@prisma/client";

// GET /api/v1/pm/schedules (ADMIN and TECHNICIAN)
export async function GET(req: Request) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Users cannot view PM schedules
  if (session.user.role === Role.USER) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") as PMScheduleStatus | null;
  const assignedTo = searchParams.get("assignedTo");
  const startDateStr = searchParams.get("startDate");
  const endDateStr = searchParams.get("endDate");

  const whereClause: any = {};

  // Filters
  if (status) {
    whereClause.status = status;
  }

  // Scope to current tech if requested
  if (session.user.role === Role.TECHNICIAN) {
    if (assignedTo === "me") {
      whereClause.assignedToId = session.user.id;
    } else if (assignedTo) {
      whereClause.assignedToId = assignedTo;
    }
  } else if (session.user.role === Role.ADMIN) {
    if (assignedTo) {
      whereClause.assignedToId = assignedTo;
    }
  }

  // Date filter
  if (startDateStr || endDateStr) {
    whereClause.scheduledDate = {};
    if (startDateStr) {
      whereClause.scheduledDate.gte = new Date(startDateStr);
    }
    if (endDateStr) {
      whereClause.scheduledDate.lte = new Date(endDateStr);
    }
  }

  try {
    const schedules = await prisma.pMSchedule.findMany({
      where: whereClause,
      orderBy: { scheduledDate: "asc" },
      include: {
        template: {
          select: {
            id: true,
            name: true,
            equipmentName: true,
            classification: true,
            frequency: true,
            estimatedDuration: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            department: true,
          },
        },
      },
    });

    return NextResponse.json(schedules);
  } catch (error: any) {
    console.error("Failed to fetch PM schedules:", error);
    return NextResponse.json(
      { error: "Failed to fetch PM schedules" },
      { status: 500 }
    );
  }
}
