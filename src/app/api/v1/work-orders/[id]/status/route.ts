import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role, WorkOrderStatus } from "@prisma/client";
import { z } from "zod";

const statusSchema = z.object({
  status: z.enum(["SUBMITTED", "ASSIGNED", "IN_PROGRESS", "ON_HOLD", "PENDING_CHECK", "COMPLETED", "CLOSED"]),
  note: z.string().optional(),
  attachments: z.array(z.string()).optional(),
});

// POST /api/v1/work-orders/:id/status
export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Only Admin or Technician can use this status endpoint
  if (session.user.role === Role.USER) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const wo = await prisma.workOrder.findUnique({
      where: { id },
    });

    if (!wo) {
      return NextResponse.json({ error: "Work order not found" }, { status: 404 });
    }

    // If Technician, verify they are assigned
    if (session.user.role === Role.TECHNICIAN) {
      const isAssigned = wo.assignedTo.includes(session.user.id);
      if (!isAssigned) {
        return NextResponse.json({ error: "Forbidden. Not assigned to this work order." }, { status: 403 });
      }
    }

    const body = await req.json();
    const result = statusSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Validation error", details: result.error.format() },
        { status: 400 }
      );
    }

    const { status, note, attachments = [] } = result.data;
    const updateData: any = { status };

    if (status === WorkOrderStatus.IN_PROGRESS && !wo.startedAt) {
      updateData.startedAt = new Date();
    } else if (status === WorkOrderStatus.COMPLETED && !wo.completedAt) {
      updateData.completedAt = new Date();
    } else if (status === WorkOrderStatus.CLOSED && !wo.closedAt) {
      updateData.closedAt = new Date();
    }

    const updatedWO = await prisma.$transaction(async (tx) => {
      const updated = await tx.workOrder.update({
        where: { id },
        data: updateData,
      });

      await tx.workOrderUpdate.create({
        data: {
          woId: id,
          userId: session.user.id,
          action: "STATUS_CHANGED",
          oldStatus: wo.status,
          newStatus: status,
          note: note || `Status diperbarui menjadi ${status}.`,
          attachments,
        },
      });

      return updated;
    });

    return NextResponse.json(updatedWO);
  } catch (error: any) {
    console.error("Failed to update status:", error);
    return NextResponse.json(
      { error: "Failed to update status" },
      { status: 500 }
    );
  }
}
