import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const hostel = await db.hostel.findUnique({
    where: { slug: slug.toLowerCase() },
    select: {
      id: true,
      name: true,
      slug: true,
      inviteCode: true,
      logoUrl: true,
      status: true,
      mealTimings: true,
      createdAt: true,
      _count: {
        select: {
          users: true,
          ratings: true,
          polls: true,
        },
      },
    },
  });

  if (!hostel) {
    return NextResponse.json({ error: "Hostel not found" }, { status: 404 });
  }

  return NextResponse.json({ hostel });
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const hostel = await db.hostel.findUnique({
    where: { slug: slug.toLowerCase() },
    include: {
      users: {
        where: { userId: session.userId },
      },
    },
  });

  if (!hostel) {
    return NextResponse.json({ error: "Hostel not found" }, { status: 404 });
  }

  const userMembership = hostel.users[0];
  const isHostelAdmin = userMembership?.role === "ADMIN" || session.isPlatformAdmin;

  if (!isHostelAdmin) {
    return NextResponse.json(
      { error: "Forbidden: Admin access required to edit hostel timings." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const { name, mealTimings, logoUrl } = body;

  const updated = await db.hostel.update({
    where: { id: hostel.id },
    data: {
      name: name || hostel.name,
      mealTimings: mealTimings || hostel.mealTimings,
      logoUrl: logoUrl !== undefined ? logoUrl : hostel.logoUrl,
    },
  });

  return NextResponse.json({ success: true, hostel: updated });
}

