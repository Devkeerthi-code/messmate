import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null });
  }

  const user = await db.user.findUnique({
    where: { id: session.userId },
    include: {
      hostels: {
        include: { hostel: true },
      },
    },
  });

  if (!user) {
    return NextResponse.json({ user: null });
  }

  const membership = session.hostelId
    ? user.hostels.find((h) => h.hostelId === session.hostelId) || user.hostels[0]
    : user.hostels[0];

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      isPlatformAdmin: session.isPlatformAdmin,
      hostelId: membership?.hostelId,
      hostelSlug: membership?.hostel?.slug,
      hostelName: membership?.hostel?.name,
      role: membership?.role,
      rollNumber: membership?.rollNumber,
    },
  });
}

