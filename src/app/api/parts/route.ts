import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const categoryId = searchParams.get("categoryId");
    const rackLocation = searchParams.get("rackLocation");
    const lowStockOnly = searchParams.get("lowStockOnly") === "true";
    const inMachinesOnly = searchParams.get("inMachinesOnly") === "true";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    const where: any = {};

    if (search) {
      where.OR = [
        { id: { contains: search, mode: "insensitive" } },
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (rackLocation) {
      where.rackLocation = rackLocation;
    }

    if (inMachinesOnly) {
      where.machineParts = { some: {} };
    }

    const [parts, total] = await Promise.all([
      prisma.part.findMany({
        where,
        include: {
          category: true,
          _count: { select: { machineParts: true } },
        },
        orderBy: { updatedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.part.count({ where }),
    ]);

    // Add computed fields (lowStockOnly handled in memory for simplicity)
    let partsWithComputed = parts.map((p: any) => ({
      ...p,
      isLowStock: p.stock <= p.minStockAlert,
      machineCount: p._count.machineParts,
    }));

    if (lowStockOnly) {
      partsWithComputed = partsWithComputed.filter((p: any) => p.isLowStock);
    }

    return NextResponse.json({
      data: partsWithComputed,
      pagination: {
        page,
        limit,
        total: lowStockOnly ? partsWithComputed.length : total,
        totalPages: Math.ceil((lowStockOnly ? partsWithComputed.length : total) / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching parts:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data suku cadang" },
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
    const { name, description, categoryId, stock, minStockAlert, price, rackLocation, vendor } = body;

    if (!name || stock === undefined || price === undefined) {
      return NextResponse.json(
        { error: "Nama, stok, dan harga wajib diisi" },
        { status: 400 }
      );
    }

    // Generate next ID
    const lastPart = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM parts ORDER BY (SUBSTRING(id FROM 4 FOR 3))::int DESC LIMIT 1
    `;
    
    let nextNum = 1;
    if (lastPart && lastPart.length > 0) {
      const lastId = lastPart[0].id;
      const num = parseInt(lastId.split("-")[1]);
      nextNum = num + 1;
    }

    const newId = `SP-${String(nextNum).padStart(3, "0")}`;

    const part = await prisma.part.create({
      data: {
        id: newId,
        name,
        description,
        categoryId,
        stock: parseInt(stock),
        minStockAlert: parseInt(minStockAlert) || 5,
        price: parseFloat(price),
        rackLocation,
        vendor,
      },
      include: { category: true },
    });

    return NextResponse.json(part, { status: 201 });
  } catch (error) {
    console.error("Error creating part:", error);
    return NextResponse.json(
      { error: "Gagal membuat suku cadang baru" },
      { status: 500 }
    );
  }
}
