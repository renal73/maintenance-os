import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role, Classification } from "@prisma/client";

// GET /api/v1/analytics/classification (ADMIN only)
export async function GET(req: Request) {
  const session = await auth();
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.role !== Role.ADMIN) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const aggregations = await prisma.workOrder.groupBy({
      by: ["classification"],
      _count: {
        id: true,
      },
    });

    // Format output nicely for Recharts pie chart representation
    const formattedData = Object.values(Classification).map((cls) => {
      const matched = aggregations.find((a) => a.classification === cls);
      return {
        name: cls,
        value: matched ? matched._count.id : 0,
      };
    });

    return NextResponse.json(formattedData);
  } catch (error: any) {
    console.error("Failed to generate classification analytics:", error);
    return NextResponse.json(
      { error: "Failed to generate classification analytics" },
      { status: 500 }
    );
  }
}
