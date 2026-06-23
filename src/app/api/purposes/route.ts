import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET() {
  try {
    const purposes = await prisma.usagePurpose.findMany({
      orderBy: { purpose: "asc" },
    });
    return NextResponse.json(purposes);
  } catch (error) {
    console.error("Error fetching purposes:", error);
    return NextResponse.json({ error: "Gagal mengambil data tujuan" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();
    const { purpose } = body;

    if (!purpose) {
      return NextResponse.json({ error: "Tujuan penggunaan wajib diisi" }, { status: 400 });
    }

    const newPurpose = await prisma.usagePurpose.create({
      data: { purpose },
    });

    return NextResponse.json(newPurpose, { status: 201 });
  } catch (error) {
    console.error("Error creating purpose:", error);
    return NextResponse.json({ error: "Gagal membuat tujuan" }, { status: 500 });
  }
}
