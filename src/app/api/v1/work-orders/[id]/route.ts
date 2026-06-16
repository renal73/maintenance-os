import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role, WorkOrderStatus, Priority, Classification } from "@prisma/client";
import { z } from "zod";

const patchWOSchema = z.object({
  title: z.string().min(5).max(200).optional(),
  description: z.string().min(10).optional(),
  location: z.string().min(2).max(200).optional(),
  classification: z.enum(["ELECTRIC", "MECHANIC", "OTHER"]).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).optional(),
  status: z.enum(["SUBMITTED", "ASSIGNED", "IN_PROGRESS", "ON_HOLD", "PENDING_CHECK", "COMPLETED", "CLOSED"]).optional(),
  adminNotes: z.string().optional(),
  estimatedDuration: z.number().int().positive().optional(),
  actualDuration: z.number().int().positive().optional(),
  rating: z.number().int().min(1).max(5).optional(),
});

// GET /api/v1/work-orders/:id
export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    const wo = await prisma.workOrder.findUnique({
      where: { id },
      include: {
        requestedBy: {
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

    if (!wo) {
      return NextResponse.json({ error: "Work order not found" }, { status: 404 });
    }

    // Role check: USER can only view their own work orders
    if (session.user.role === Role.USER && wo.requestedById !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Resolve assigned technicians' profiles
    let assignedTechnicians: any[] = [];
    if (wo.assignedTo.length > 0) {
      assignedTechnicians = await prisma.user.findMany({
        where: { id: { in: wo.assignedTo } },
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
          department: true,
        },
      });
    }

    return NextResponse.json({
      ...wo,
      assignedTechnicians,
    });
  } catch (error: any) {
    console.error("Failed to retrieve work order:", error);
    return NextResponse.json(
      { error: "Failed to retrieve work order" },
      { status: 500 }
    );
  }
}

// PATCH /api/v1/work-orders/:id
export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
    const result = patchWOSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Validation error", details: result.error.format() },
        { status: 400 }
      );
    }

    const updates = result.data;
    const updateData: any = {};
    const logNote = body.note || "";
    const attachments = body.attachments || [];

    // Enforce role-based fields update
    if (session.user.role === Role.USER) {
      // Regular user can only update rating, set status to CLOSED (verification), or edit info if still SUBMITTED
      if (updates.rating !== undefined) {
        updateData.rating = updates.rating;
      }
      
      if (updates.status === WorkOrderStatus.CLOSED) {
        if (wo.status !== WorkOrderStatus.COMPLETED && wo.status !== WorkOrderStatus.PENDING_CHECK) {
          return NextResponse.json(
            { error: "Can only close completed or pending check work orders" },
            { status: 400 }
          );
        }
        updateData.status = WorkOrderStatus.CLOSED;
        updateData.closedAt = new Date();
      }

      if (wo.status === WorkOrderStatus.SUBMITTED) {
        if (updates.title) updateData.title = updates.title;
        if (updates.description) updateData.description = updates.description;
        if (updates.location) updateData.location = updates.location;
      }
    } else if (session.user.role === Role.TECHNICIAN) {
      // Technicians can update status, actualDuration, startedAt, completedAt
      const isAssigned = wo.assignedTo.includes(session.user.id);
      if (!isAssigned) {
        return NextResponse.json({ error: "Forbidden. Not assigned to this work order." }, { status: 403 });
      }

      if (updates.status) {
        // Validation on allowed transitions
        updateData.status = updates.status;
        if (updates.status === WorkOrderStatus.IN_PROGRESS && !wo.startedAt) {
          updateData.startedAt = new Date();
        } else if (updates.status === WorkOrderStatus.COMPLETED && !wo.completedAt) {
          updateData.completedAt = new Date();
        }
      }
      if (updates.actualDuration !== undefined) {
        updateData.actualDuration = updates.actualDuration;
      }
    } else if (session.user.role === Role.ADMIN) {
      // Admin can update anything
      if (updates.title) updateData.title = updates.title;
      if (updates.description) updateData.description = updates.description;
      if (updates.location) updateData.location = updates.location;
      if (updates.classification) updateData.classification = updates.classification;
      if (updates.priority) updateData.priority = updates.priority;
      if (updates.adminNotes !== undefined) updateData.adminNotes = updates.adminNotes;
      if (updates.estimatedDuration !== undefined) updateData.estimatedDuration = updates.estimatedDuration;
      if (updates.actualDuration !== undefined) updateData.actualDuration = updates.actualDuration;
      if (updates.rating !== undefined) updateData.rating = updates.rating;
      
      if (updates.status) {
        updateData.status = updates.status;
        if (updates.status === WorkOrderStatus.IN_PROGRESS && !wo.startedAt) {
          updateData.startedAt = new Date();
        } else if (updates.status === WorkOrderStatus.COMPLETED && !wo.completedAt) {
          updateData.completedAt = new Date();
        } else if (updates.status === WorkOrderStatus.CLOSED && !wo.closedAt) {
          updateData.closedAt = new Date();
        }
      }
    }

    // Perform database updates & transaction logging if status has changed
    const updatedWO = await prisma.$transaction(async (tx) => {
      const resultWO = await tx.workOrder.update({
        where: { id },
        data: updateData,
      });

      if (updateData.status && updateData.status !== wo.status) {
        await tx.workOrderUpdate.create({
          data: {
            woId: id,
            userId: session.user.id,
            action: "STATUS_CHANGED",
            oldStatus: wo.status,
            newStatus: updateData.status,
            note: logNote || `Status diubah dari ${wo.status} menjadi ${updateData.status}.`,
            attachments: attachments,
          },
        });
      } else if (logNote) {
        // If status didn't change but user added a progress update note
        await tx.workOrderUpdate.create({
          data: {
            woId: id,
            userId: session.user.id,
            action: "NOTE_ADDED",
            note: logNote,
            attachments: attachments,
          },
        });
      }

      return resultWO;
    });

    return NextResponse.json(updatedWO);
  } catch (error: any) {
    console.error("Failed to update work order:", error);
    return NextResponse.json(
      { error: "Failed to update work order" },
      { status: 500 }
    );
  }
}

// DELETE /api/v1/work-orders/:id
export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Only Admin can delete a work order
  if (session.user.role !== Role.ADMIN) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    // Perform database delete (cascades work order updates automatically due to schema definition)
    await prisma.workOrder.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Work order successfully deleted" });
  } catch (error: any) {
    console.error("Failed to delete work order:", error);
    return NextResponse.json(
      { error: "Failed to delete work order" },
      { status: 500 }
    );
  }
}
