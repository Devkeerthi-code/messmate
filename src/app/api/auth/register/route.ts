import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword, signSessionToken, COOKIE_NAME } from "@/lib/auth";
import { trackUsageMetric } from "@/lib/usage";

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  inviteCode: z.string().optional(),
  rollNumber: z.string().optional(),
  roomNumber: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const { name, email, password, inviteCode, rollNumber, roomNumber } = parsed.data;

    const existingUser = await db.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    let user = existingUser;

    if (!user) {
      const passwordHash = await hashPassword(password);
      user = await db.user.create({
        data: {
          name,
          email: email.toLowerCase(),
          passwordHash,
        },
      });
    }

    let hostelMembership = null;

    if (inviteCode) {
      const hostel = await db.hostel.findUnique({
        where: { inviteCode: inviteCode.trim().toUpperCase() },
      });

      if (!hostel) {
        return NextResponse.json(
          { error: "Invalid hostel invite code." },
          { status: 404 }
        );
      }

      if (hostel.status === "SUSPENDED") {
        return NextResponse.json(
          { error: "This hostel has been suspended by the platform administrator." },
          { status: 403 }
        );
      }

      if (!rollNumber) {
        return NextResponse.json(
          { error: "Roll number is required to join this hostel." },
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

      if (existingRoll && existingRoll.userId !== user.id) {
        return NextResponse.json(
          { error: "This roll number is already registered for this hostel." },
          { status: 400 }
        );
      }

      // Create or update membership
      hostelMembership = await db.userHostel.upsert({
        where: {
          hostelId_userId: {
            hostelId: hostel.id,
            userId: user.id,
          },
        },
        create: {
          hostelId: hostel.id,
          userId: user.id,
          rollNumber: rollNumber.trim().toUpperCase(),
          roomNumber: roomNumber?.trim() || null,
          role: "STUDENT",
        },
        update: {
          rollNumber: rollNumber.trim().toUpperCase(),
          roomNumber: roomNumber?.trim() || null,
        },
        include: { hostel: true },
      });

      await trackUsageMetric("STUDENT_JOINED", hostel.id, { rollNumber });
    }

    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      isPlatformAdmin: user.isPlatformAdmin,
      hostelId: hostelMembership?.hostelId,
      role: hostelMembership?.role,
      rollNumber: hostelMembership?.rollNumber,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        hostelSlug: hostelMembership?.hostel?.slug,
        hostelName: hostelMembership?.hostel?.name,
        role: hostelMembership?.role,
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
  } catch (error: any) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Registration failed. Please check your details." },
      { status: 500 }
    );
  }
}

