import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession, signSessionToken, COOKIE_NAME } from "@/lib/auth";
import { trackUsageMetric } from "@/lib/usage";

const joinSchema = z.object({
  rollNumber: z.string().min(1, "Roll number is required"),
  inviteCode: z.string().min(1, "Invite code is required"),
  roomNumber: z.string().optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: "Please log in or register before joining a hostel." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const parsed = joinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const { rollNumber, inviteCode, roomNumber } = parsed.data;

    const hostel = await db.hostel.findUnique({
      where: { slug: slug.toLowerCase() },
    });

    if (!hostel) {
      return NextResponse.json({ error: "Hostel not found" }, { status: 404 });
    }

    if (hostel.status === "SUSPENDED") {
      return NextResponse.json(
        { error: "This hostel is suspended by the platform administrator." },
        { status: 403 }
      );
    }

    if (hostel.inviteCode.toUpperCase() !== inviteCode.trim().toUpperCase()) {
      return NextResponse.json(
        { error: "Invalid invite code for this hostel." },
        { status: 400 }
      );
    }

    // Check roll number uniqueness per hostel
    const existingRoll = await db.userHostel.findUnique({
      where: {
        hostelId_rollNumber: {
          hostelId: hostel.id,
          rollNumber: rollNumber.trim().toUpperCase(),
        },
      },
    });

    if (existingRoll && existingRoll.userId !== session.userId) {
      return NextResponse.json(
        { error: "This roll number is already registered for this hostel." },
        { status: 400 }
      );
    }

    const membership = await db.userHostel.upsert({
      where: {
        hostelId_userId: {
          hostelId: hostel.id,
          userId: session.userId,
        },
      },
      create: {
        hostelId: hostel.id,
        userId: session.userId,
        rollNumber: rollNumber.trim().toUpperCase(),
        roomNumber: roomNumber?.trim() || null,
        role: "STUDENT",
      },
      update: {
        rollNumber: rollNumber.trim().toUpperCase(),
        roomNumber: roomNumber?.trim() || null,
      },
    });

    await trackUsageMetric("STUDENT_JOINED", hostel.id, { rollNumber });

    // Update session token
    const token = await signSessionToken({
      userId: session.userId,
      email: session.email,
      name: session.name,
      isPlatformAdmin: session.isPlatformAdmin,
      hostelId: hostel.id,
      role: membership.role,
      rollNumber: membership.rollNumber,
    });

    const response = NextResponse.json({
      success: true,
      hostel: {
        id: hostel.id,
        name: hostel.name,
        slug: hostel.slug,
        role: membership.role,
      },
    });

    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });

    return response;
  } catch (err: any) {
    console.error("Join hostel error:", err);
    return NextResponse.json(
      { error: "Failed to join hostel." },
      { status: 500 }
    );
  }
}

