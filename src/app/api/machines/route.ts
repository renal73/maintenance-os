import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const area = searchParams.get("area");
    const status = searchParams.get("status");

    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { code: { contains: search, mode: "insensitive" } },
      ];
    }

    if (area) {
      where.area = area;
    }

    if (status) {
      where.status = status;
    }

    const machines = await prisma.machine.findMany({
      where,
      include: {
        _count: { select: { machineParts: true } },
        machineParts: {
          include: { part: true },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    // Add computed fields
    const machinesWithComputed = machines.map((m: any) => ({
      ...m,
      hasLowStockParts: m.machineParts.some(
        (mp: any) => mp.part.stock <= mp.recommendedMinQty
      ),
      electricalPartsCount: m.machineParts.filter(
        (mp: any) => mp.partType === "ELECTRICAL"
      ).length,
      mechanicalPartsCount: m.machineParts.filter(
        (mp: any) => mp.partType === "MECHANICAL"
      ).length,
    }));

    return NextResponse.json(machinesWithComputed);
  } catch (error) {
    console.error("Error fetching machines:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data mesin" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();
    const { name, description, area, status } = body;

    if (!name) {
      return NextResponse.json(
        { error: "Nama mesin wajib diisi" },
        { status: 400 }
      );
    }

    // Generate code
    const lastMachine = await prisma.$queryRaw<{ code: string }[]>`
      SELECT code FROM machines ORDER BY (SUBSTRING(code FROM 4 FOR 3))::int DESC LIMIT 1
    `;
    
    let nextNum = 1;
    if (lastMachine && lastMachine.length > 0) {
      const lastCode = lastMachine[0].code;
      const num = parseInt(lastCode.split("-")[1]);
      nextNum = num + 1;
    }

    const newCode = `MCH-${String(nextNum).padStart(3, "0")}`;

    const machine = await prisma.machine.create({
      data: {
        code: newCode,
        name,
        description,
        area,
        status: status || "ACTIVE",
      },
    });

    return NextResponse.json(machine, { status: 201 });
  } catch (error) {
    console.error("Error creating machine:", error);
    return NextResponse.json(
      { error: "Gagal membuat mesin baru" },
      { status: 500 }
    );
  }
}
