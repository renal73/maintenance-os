import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

// GET /api/transactions - List all transactions (inbound & outbound)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "all";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    if (type === "inbound") {
      const [transactions, total] = await Promise.all([
        prisma.inboundTransaction.findMany({
          include: { part: true },
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.inboundTransaction.count(),
      ]);
      return NextResponse.json({ data: transactions, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
    }

    if (type === "outbound") {
      const [transactions, total] = await Promise.all([
        prisma.outboundTransaction.findMany({
          include: { part: true, machine: true },
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.outboundTransaction.count(),
      ]);
      
      // Fetch purpose names for each transaction
      const purposeIds = transactions.map((t: { purposeId: string | null }) => t.purposeId).filter(Boolean) as string[];
      const purposes = purposeIds.length > 0 
        ? await prisma.usagePurpose.findMany({ where: { id: { in: purposeIds } } })
        : [];
      const purposeMap = new Map(purposes.map((p: { id: string }) => [p.id, p]));
      
      const transactionsWithPurpose = transactions.map((t: { purposeId: string | null; [key: string]: unknown }) => ({
        ...t,
        purpose: t.purposeId ? purposeMap.get(t.purposeId) : null,
      }));
      
      return NextResponse.json({ data: transactionsWithPurpose, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
    }

    // All transactions
    const [inbound, outbound] = await Promise.all([
      prisma.inboundTransaction.findMany({
        include: { part: true },
        orderBy: { createdAt: "desc" },
        take: limit,
      }),
      prisma.outboundTransaction.findMany({
        include: { part: true, machine: true },
        orderBy: { createdAt: "desc" },
        take: limit,
      }),
    ]);

    // Fetch purposes for outbound
    const purposeIds = outbound.map((t: { purposeId: string | null }) => t.purposeId).filter(Boolean) as string[];
    const purposes = purposeIds.length > 0 
      ? await prisma.usagePurpose.findMany({ where: { id: { in: purposeIds } } })
      : [];
    const purposeMap = new Map(purposes.map((p: { id: string }) => [p.id, p]));
    
    const outboundWithPurpose = outbound.map((t: { purposeId: string | null; [key: string]: unknown }) => ({
      ...t,
      purpose: t.purposeId ? purposeMap.get(t.purposeId) : null,
    }));

    return NextResponse.json({
      data: {
        inbound: inbound.map((t: { [key: string]: unknown }) => ({ ...t, type: "inbound" })),
        outbound: outboundWithPurpose.map((t: { [key: string]: unknown }) => ({ ...t, type: "outbound" })),
      },
    });
  } catch (error) {
    console.error("Error fetching transactions:", error);
    return NextResponse.json({ error: "Gagal mengambil data transaksi" }, { status: 500 });
  }
}

// POST /api/transactions - Create inbound or outbound transaction
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { type, partId, quantity, price, vendor, purposeId, machineId } = body;

    if (!type || !partId || !quantity) {
      return NextResponse.json({ error: "Data tidak lengkap" }, { status: 400 });
    }

    // Check if part exists
    const part = await prisma.part.findUnique({ where: { id: partId } });
    if (!part) {
      return NextResponse.json({ error: "Suku cadang tidak ditemukan" }, { status: 404 });
    }

    if (type === "inbound") {
      // Only Admin can create inbound
      if (session.user.role !== "ADMIN") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
      }

      if (!price) {
        return NextResponse.json({ error: "Harga wajib diisi untuk barang masuk" }, { status: 400 });
      }

      // Calculate weighted average price
      const totalValue = part.stock * part.price + quantity * price;
      const newStock = part.stock + quantity;
      const newPrice = newStock > 0 ? totalValue / newStock : price;

      // Create transaction and update stock atomically
      const [transaction] = await prisma.$transaction([
        prisma.inboundTransaction.create({
          data: {
            partId,
            quantity: parseInt(quantity),
            price: parseFloat(price),
            vendor,
            createdBy: session.user.id,
          },
          include: { part: true },
        }),
        prisma.part.update({
          where: { id: partId },
          data: {
            stock: { increment: parseInt(quantity) },
            price: newPrice,
          },
        }),
      ]);

      return NextResponse.json(transaction, { status: 201 });
    }

    if (type === "outbound") {
      // Check stock availability
      if (part.stock < quantity) {
        return NextResponse.json(
          { error: `Stok tidak mencukupi. Stok tersedia: ${part.stock}` },
          { status: 400 }
        );
      }

      // Create transaction and update stock atomically
      const [transaction] = await prisma.$transaction([
        prisma.outboundTransaction.create({
          data: {
            partId,
            quantity: parseInt(quantity),
            purposeId,
            machineId,
            createdBy: session.user.id,
          },
          include: { part: true, machine: true },
        }),
        prisma.part.update({
          where: { id: partId },
          data: { stock: { decrement: parseInt(quantity) } },
        }),
      ]);

      // Fetch purpose if exists
      let purpose = null;
      if (transaction.purposeId) {
        purpose = await prisma.usagePurpose.findUnique({ where: { id: transaction.purposeId } });
      }

      return NextResponse.json({ ...transaction, purpose }, { status: 201 });
    }

    return NextResponse.json({ error: "Tipe transaksi tidak valid" }, { status: 400 });
  } catch (error) {
    console.error("Error creating transaction:", error);
    return NextResponse.json({ error: "Gagal membuat transaksi" }, { status: 500 });
  }
}
