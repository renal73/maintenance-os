import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role, WorkOrderStatus } from "@prisma/client";

// GET /api/v1/analytics/technician-load (ADMIN only)
export async function GET(req: Request) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.role !== Role.ADMIN) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // 1. Fetch all active technicians
    const technicians = await prisma.user.findMany({
      where: {
        role: Role.TECHNICIAN,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        department: true,
      },
    });

    // 2. Fetch all active work orders
    const activeWOs = await prisma.workOrder.findMany({
      where: {
        status: {
          notIn: [WorkOrderStatus.COMPLETED, WorkOrderStatus.CLOSED],
        },
      },
      select: {
        assignedTo: true,
      },
    });

    // 3. Map load count in memory
    const data = technicians.map((tech) => {
      const activeJobs = activeWOs.filter((wo) => wo.assignedTo.includes(tech.id)).length;
      
      let availabilityStatus = "AVAILABLE"; // 0-1 jobs
      if (activeJobs >= 3) {
        availabilityStatus = "OVERLOADED"; // 3+ jobs
      } else if (activeJobs >= 2) {
        availabilityStatus = "BUSY"; // 2 jobs
      }

      return {
        id: tech.id,
        name: tech.name,
        email: tech.email,
        avatarUrl: tech.avatarUrl,
        department: tech.department,
        activeJobs,
        availabilityStatus,
      };
    });

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Failed to generate technician load analytics:", error);
    return NextResponse.json(
      { error: "Failed to generate technician load analytics" },
      { status: 500 }
    );
  }
}
