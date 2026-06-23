import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const range = searchParams.get("range") || "30";

    const days = parseInt(range);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Fetch all parts for stats
    const parts = await prisma.part.findMany({
      select: { 
        id: true, 
        name: true, 
        stock: true, 
        price: true, 
        minStockAlert: true,
        rackLocation: true 
      }
    });

    const totalParts = parts.length;
    const totalValue = parts.reduce((sum: number, p) => sum + p.stock * p.price, 0);
    const lowStockParts = parts.filter((p) => p.stock <= p.minStockAlert);
    const lowStockItems = lowStockParts.slice(0, 10).map((p) => ({
      id: p.id,
      name: p.name,
      stock: p.stock,
      minStockAlert: p.minStockAlert,
      rackLocation: p.rackLocation,
    }));

    // Machine stats
    const totalMachines = await prisma.machine.count();
    const activeMachines = await prisma.machine.count({ where: { status: "ACTIVE" } });

    // Outbound this month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const outboundThisMonth = await prisma.outboundTransaction.aggregate({
      where: { createdAt: { gte: startOfMonth } },
      _sum: { quantity: true },
    });

    // Chart data - use simple date grouping
    const dailyInbound = await prisma.inboundTransaction.findMany({
      where: { createdAt: { gte: startDate } },
      select: { createdAt: true, quantity: true },
      orderBy: { createdAt: "asc" },
    });

    const dailyOutbound = await prisma.outboundTransaction.findMany({
      where: { createdAt: { gte: startDate } },
      select: { createdAt: true, quantity: true },
      orderBy: { createdAt: "asc" },
    });

    // Aggregate by date
    const chartData: { date: string; inbound: number; outbound: number }[] = [];
    const dateMap = new Map<string, { inbound: number; outbound: number }>();

    dailyInbound.forEach((d) => {
      const date = d.createdAt.toISOString().split("T")[0];
      const current = dateMap.get(date) || { inbound: 0, outbound: 0 };
      dateMap.set(date, { ...current, inbound: current.inbound + d.quantity });
    });

    dailyOutbound.forEach((d) => {
      const date = d.createdAt.toISOString().split("T")[0];
      const current = dateMap.get(date) || { inbound: 0, outbound: 0 };
      dateMap.set(date, { ...current, outbound: current.outbound + d.quantity });
    });

    dateMap.forEach((value, key) => {
      chartData.push({ date: key, ...value });
    });

    chartData.sort((a, b) => a.date.localeCompare(b.date));

    // Top 4 outbound parts - fetch all and filter in JS
    const allOutbound = await prisma.outboundTransaction.findMany({
      select: { partId: true, quantity: true },
    });
    
    const outboundByPart = new Map<string, number>();
    allOutbound.forEach((t) => {
      const current = outboundByPart.get(t.partId) || 0;
      outboundByPart.set(t.partId, current + t.quantity);
    });
    
    const sortedParts = Array.from(outboundByPart.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    
    const topOutboundParts = await Promise.all(
      sortedParts.map(async ([partId, totalQuantity]) => {
        const part = await prisma.part.findUnique({ 
          where: { id: partId },
          select: { name: true }
        });
        return { partId, partName: part?.name || partId, totalQuantity };
      })
    );

    // Machine alerts
    const machinesWithParts = await prisma.machine.findMany({
      include: {
        machineParts: {
          include: { part: true },
        },
      },
    });

    const machineAlerts = machinesWithParts
      .map((m) => {
        const criticalParts = m.machineParts
          .filter((mp) => mp.part.stock <= mp.recommendedMinQty)
          .map((mp) => ({
            name: mp.part.name,
            stock: mp.part.stock,
            minStock: mp.recommendedMinQty,
          }));
        return {
          id: m.id,
          name: m.name,
          code: m.code,
          criticalParts,
        };
      })
      .filter((m) => m.criticalParts.length > 0);

    return NextResponse.json({
      stats: {
        totalParts,
        totalValue,
        outboundThisMonth: outboundThisMonth._sum.quantity || 0,
        lowStockCount: lowStockParts.length,
        totalMachines,
        activeMachines,
      },
      chartData,
      topOutboundParts,
      lowStockItems,
      machineAlerts,
    });
  } catch (error) {
    console.error("Error fetching dashboard data:", error);
    return NextResponse.json({ error: "Gagal mengambil data dashboard" }, { status: 500 });
  }
}
