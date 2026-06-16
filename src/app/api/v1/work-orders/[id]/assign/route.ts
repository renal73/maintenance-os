import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role, WorkOrderStatus } from "@prisma/client";
import { z } from "zod";

const assignSchema = z.object({
  assignedTo: z.array(z.string().uuid("Invalid technician ID format")),
});

// POST /api/v1/work-orders/:id/assign
export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Only Admin can assign technicians
  if (session.user.role !== Role.ADMIN) {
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

    const body = await req.json();
    const result = assignSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Validation error", details: result.error.format() },
        { status: 400 }
      );
    }

    const { assignedTo } = result.data;

    // Verify all technician IDs exist in the database and have the TECHNICIAN role
    const users = await prisma.user.findMany({
      where: {
        id: { in: assignedTo },
        role: Role.TECHNICIAN,
      },
      select: { id: true, name: true },
    });

    if (users.length !== assignedTo.length) {
      return NextResponse.json(
        { error: "One or more user IDs do not exist or are not technicians" },
        { status: 400 }
      );
    }

    const technicianNames = users.map((u) => u.name).join(", ");
    const nextStatus = wo.status === WorkOrderStatus.SUBMITTED ? WorkOrderStatus.ASSIGNED : wo.status;

    const updatedWO = await prisma.$transaction(async (tx) => {
      const updated = await tx.workOrder.update({
        where: { id },
        data: {
          assignedTo,
          status: nextStatus,
        },
      });

      await tx.workOrderUpdate.create({
        data: {
          woId: id,
          userId: session.user.id,
          action: "ASSIGNED",
          oldStatus: wo.status,
          newStatus: nextStatus,
          note: `Ditugaskan kepada teknisi: ${technicianNames}.`,
        },
      });

      return updated;
    });

    return NextResponse.json(updatedWO);
  } catch (error: any) {
    console.error("Failed to assign work order:", error);
    return NextResponse.json(
      { error: "Failed to assign work order" },
      { status: 500 }
    );
  }
}
