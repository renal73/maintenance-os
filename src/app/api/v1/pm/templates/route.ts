import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role, Classification, PMFrequency } from "@prisma/client";
import { z } from "zod";

const createTemplateSchema = z.object({
  name: z.string().min(5, "Nama template minimal 5 karakter").max(200),
  equipmentName: z.string().min(2, "Nama peralatan minimal 2 karakter").max(200),
  description: z.string().optional(),
  classification: z.enum(["ELECTRIC", "MECHANIC", "OTHER"]),
  frequency: z.enum(["DAILY", "WEEKLY", "MONTHLY", "QUARTERLY", "YEARLY"]),
  estimatedDuration: z.number().int().positive("Durasi harus bilangan positif").optional(),
  defaultTechnicianId: z.string().uuid("ID teknisi default tidak valid").optional(),
  checklistItems: z.array(
    z.object({
      id: z.string(),
      label: z.string().min(1, "Label checklist tidak boleh kosong"),
      required: z.boolean().default(true),
    })
  ).min(1, "Minimal harus ada 1 item checklist"),
});

// GET /api/v1/pm/templates (ADMIN only)
export async function GET(req: Request) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.role !== Role.ADMIN) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const templates = await prisma.pMTemplate.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        defaultTechnician: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
            department: true,
          },
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json(templates);
  } catch (error: any) {
    console.error("Failed to fetch PM templates:", error);
    return NextResponse.json(
      { error: "Failed to fetch PM templates" },
      { status: 500 }
    );
  }
}

// POST /api/v1/pm/templates (ADMIN only)
export async function POST(req: Request) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.role !== Role.ADMIN) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const result = createTemplateSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Validation error", details: result.error.format() },
        { status: 400 }
      );
    }

    const {
      name,
      equipmentName,
      description,
      classification,
      frequency,
      estimatedDuration,
      defaultTechnicianId,
      checklistItems,
    } = result.data;

    // Verify default technician exists if provided
    if (defaultTechnicianId) {
      const tech = await prisma.user.findUnique({
        where: { id: defaultTechnicianId, role: Role.TECHNICIAN },
      });
      if (!tech) {
        return NextResponse.json(
          { error: "Default technician does not exist or does not have the technician role" },
          { status: 400 }
        );
      }
    }

    const newTemplate = await prisma.pMTemplate.create({
      data: {
        name,
        equipmentName,
        description,
        classification,
        frequency,
        estimatedDuration,
        defaultTechnicianId,
        checklistItems,
        createdById: session.user.id,
      },
    });

    return NextResponse.json(newTemplate, { status: 201 });
  } catch (error: any) {
    console.error("Failed to create PM template:", error);
    return NextResponse.json(
      { error: "Failed to create PM template" },
      { status: 500 }
    );
  }
}
