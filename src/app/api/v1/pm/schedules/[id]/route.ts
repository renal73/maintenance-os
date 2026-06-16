import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role, PMScheduleStatus } from "@prisma/client";
import { z } from "zod";

const patchScheduleSchema = z.object({
  status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED", "SKIPPED"]).optional(),
  checklistData: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      checked: z.boolean(),
      note: z.string().optional().nullable(),
    })
  ).optional(),
  technicianNotes: z.string().optional().nullable(),
  attachments: z.array(z.string()).optional(),
});

// PATCH /api/v1/pm/schedules/:id
export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Users cannot update PM schedules
  if (session.user.role === Role.USER) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const schedule = await prisma.pMSchedule.findUnique({
      where: { id },
    });

    if (!schedule) {
      return NextResponse.json({ error: "PM schedule not found" }, { status: 404 });
    }

    // If Technician, verify they are assigned to it
    if (session.user.role === Role.TECHNICIAN && schedule.assignedToId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden. Not assigned to this PM schedule." }, { status: 403 });
    }

    const body = await req.json();
    const result = patchScheduleSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Validation error", details: result.error.format() },
        { status: 400 }
      );
    }

    const updates = result.data;
    const updateData: any = {};

    if (updates.status) {
      updateData.status = updates.status;
      if (updates.status === PMScheduleStatus.COMPLETED && schedule.status !== PMScheduleStatus.COMPLETED) {
        updateData.completedAt = new Date();
      }
    }
    
    if (updates.checklistData !== undefined) {
      updateData.checklistData = updates.checklistData;
    }

    if (updates.technicianNotes !== undefined) {
      updateData.technicianNotes = updates.technicianNotes;
    }

    if (updates.attachments !== undefined) {
      updateData.attachments = updates.attachments;
    }

    const updatedSchedule = await prisma.pMSchedule.update({
      where: { id },
      data: updateData,
      include: {
        template: {
          select: {
            name: true,
            equipmentName: true,
          },
        },
      },
    });

    return NextResponse.json(updatedSchedule);
  } catch (error: any) {
    console.error("Failed to update PM schedule:", error);
    return NextResponse.json(
      { error: "Failed to update PM schedule" },
      { status: 500 }
    );
  }
}
