import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";

// GET /api/v1/work-orders/:id/timeline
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
    // Check if work order exists
    const wo = await prisma.workOrder.findUnique({
      where: { id },
      select: { requestedById: true },
    });

    if (!wo) {
      return NextResponse.json({ error: "Work order not found" }, { status: 404 });
    }

    // Role check: USER can only view timeline of their own work orders
    if (session.user.role === Role.USER && wo.requestedById !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Fetch timeline updates
    const updates = await prisma.workOrderUpdate.findMany({
      where: { woId: id },
      orderBy: { createdAt: "asc" }, // chronological order
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            role: true,
            department: true,
          },
        },
      },
    });

    return NextResponse.json(updates);
  } catch (error: any) {
    console.error("Failed to fetch timeline:", error);
    return NextResponse.json(
      { error: "Failed to fetch timeline" },
      { status: 500 }
    );
  }
}
