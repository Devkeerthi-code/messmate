import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || !session.isPlatformAdmin) {
    return NextResponse.json(
      { error: "Forbidden: Platform Administrator access required." },
      { status: 403 }
    );
  }

  const hostels = await db.hostel.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: {
          users: true,
          ratings: true,
          polls: true,
        },
      },
    },
  });

  return NextResponse.json({ hostels });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !session.isPlatformAdmin) {
    return NextResponse.json(
      { error: "Forbidden: Platform Administrator access required." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const { hostelId, status } = body;

  if (!hostelId || !["ACTIVE", "SUSPENDED"].includes(status)) {
    return NextResponse.json(
      { error: "Invalid hostelId or status (ACTIVE or SUSPENDED)." },
      { status: 400 }
    );
  }

  const updated = await db.hostel.update({
    where: { id: hostelId },
    data: { status },
  });

  return NextResponse.json({ success: true, hostel: updated });
}

