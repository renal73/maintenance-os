import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role, Classification, Priority, WorkOrderStatus } from "@prisma/client";
import { z } from "zod";

const createWOSchema = z.object({
  title: z.string().min(5, "Judul minimal 5 karakter").max(200),
  description: z.string().min(10, "Deskripsi minimal 10 karakter"),
  location: z.string().min(2, "Lokasi minimal 2 karakter").max(200),
  classification: z.enum(["ELECTRIC", "MECHANIC", "OTHER"]),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"),
});

// GET /api/v1/work-orders
export async function GET(req: Request) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "10", 10);
  const skip = (page - 1) * limit;

  // Filter params
  const status = searchParams.get("status") as WorkOrderStatus | null;
  const priority = searchParams.get("priority") as Priority | null;
  const classification = searchParams.get("classification") as Classification | null;
  const location = searchParams.get("location") || undefined;
  const assignedTo = searchParams.get("assignedTo") || undefined;
  const search = searchParams.get("search") || undefined;

  const whereClause: any = {};

  // Role-based restrictions
  if (session.user.role === Role.USER) {
    // Regular users can only see their own requests
    whereClause.requestedById = session.user.id;
  } else if (session.user.role === Role.TECHNICIAN) {
    // Technicians can see all, but support filtration for their personal workload board
    if (assignedTo === "me") {
      whereClause.assignedTo = { has: session.user.id };
    } else if (assignedTo) {
      whereClause.assignedTo = { has: assignedTo };
    }
  } else if (session.user.role === Role.ADMIN) {
    if (assignedTo) {
      whereClause.assignedTo = { has: assignedTo };
    }
  }

  // Apply other filters
  if (status) whereClause.status = status;
  if (priority) whereClause.priority = priority;
  if (classification) whereClause.classification = classification;
  if (location) {
    whereClause.location = { contains: location, mode: "insensitive" };
  }

  // Global search (woNumber, title, description, location)
  if (search) {
    whereClause.OR = [
      { woNumber: { contains: search, mode: "insensitive" } },
      { title: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
      { location: { contains: search, mode: "insensitive" } },
    ];
  }

  try {
    const [total, data] = await prisma.$transaction([
      prisma.workOrder.count({ where: whereClause }),
      prisma.workOrder.findMany({
        where: whereClause,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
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
      }),
    ]);

    return NextResponse.json({
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("Failed to fetch work orders:", error);
    return NextResponse.json(
      { error: "Failed to fetch work orders" },
      { status: 500 }
    );
  }
}

// POST /api/v1/work-orders
export async function POST(req: Request) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const result = createWOSchema.safeParse(body);
    
    if (!result.success) {
      return NextResponse.json(
        { error: "Validation error", details: result.error.format() },
        { status: 400 }
      );
    }

    const { title, description, location, classification, priority } = result.data;
    const attachments = body.attachments || []; // optional array of urls

    // Generate custom WO number: WO-YYYYMM-XXXX
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const prefix = `WO-${year}${month}-`;

    // We use a transaction to query and insert, and manual locking is approximated via Prisma transaction
    const wo = await prisma.$transaction(async (tx) => {
      const latestWO = await tx.workOrder.findFirst({
        where: {
          woNumber: {
            startsWith: prefix,
          },
        },
        orderBy: {
          woNumber: "desc",
        },
      });

      let nextSeq = 1;
      if (latestWO) {
        const parts = latestWO.woNumber.split("-");
        const lastSeq = parseInt(parts[2], 10);
        if (!isNaN(lastSeq)) {
          nextSeq = lastSeq + 1;
        }
      }
      const woNumber = `${prefix}${String(nextSeq).padStart(4, "0")}`;

      // Create work order
      const newWO = await tx.workOrder.create({
        data: {
          woNumber,
          title,
          description,
          location,
          classification,
          priority,
          status: WorkOrderStatus.SUBMITTED,
          requestedById: session.user.id,
          assignedTo: [],
          attachments: attachments,
        },
      });

      // Create activity log
      await tx.workOrderUpdate.create({
        data: {
          woId: newWO.id,
          userId: session.user.id,
          action: "STATUS_CHANGED",
          newStatus: WorkOrderStatus.SUBMITTED,
          note: "Work order dilaporkan oleh pemohon.",
          attachments: attachments,
        },
      });

      return newWO;
    });

    return NextResponse.json(wo, { status: 201 });
  } catch (error: any) {
    console.error("Failed to create work order:", error);
    return NextResponse.json(
      { error: "Failed to create work order" },
      { status: 500 }
    );
  }
}
