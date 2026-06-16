import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";

// GET /api/v1/analytics/top-areas (ADMIN only)
export async function GET(req: Request) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.role !== Role.ADMIN) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const topAreas = await prisma.workOrder.groupBy({
      by: ["location"],
      _count: {
        id: true,
      },
      orderBy: {
        _count: {
          id: "desc",
        },
      },
      take: 10,
    });

    const formattedData = topAreas.map((area) => ({
      name: area.location,
      count: area._count.id,
    }));

    return NextResponse.json(formattedData);
  } catch (error: any) {
    console.error("Failed to generate top areas analytics:", error);
    return NextResponse.json(
      { error: "Failed to generate top areas analytics" },
      { status: 500 }
    );
  }
}
