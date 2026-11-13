import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const hostel = await db.hostel.findUnique({
      where: { slug: slug.toLowerCase() },
      include: {
        users: { where: { userId: session.userId } },
      },
    });

    if (!hostel) {
      return NextResponse.json({ error: "Hostel not found" }, { status: 404 });
    }

    const membership = hostel.users[0];
    const isAuthorized =
      membership?.role === "ADMIN" ||
      membership?.role === "COMMITTEE" ||
      session.isPlatformAdmin;

    if (!isAuthorized) {
      return NextResponse.json(
        { error: "Forbidden: Committee access required." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const sourceWeek = body.sourceWeek || 1;
    const targetWeek = body.targetWeek || sourceWeek + 1;

    const sourceItems = await db.menuItem.findMany({
      where: {
        hostelId: hostel.id,
        weekNumber: sourceWeek,
      },
    });

    if (sourceItems.length === 0) {
      return NextResponse.json(
        { error: "No menu items found for source week to copy." },
        { status: 404 }
      );
    }

    for (const item of sourceItems) {
      await db.menuItem.upsert({
        where: {
          hostelId_dayOfWeek_mealType_weekNumber: {
            hostelId: hostel.id,
            dayOfWeek: item.dayOfWeek,
            mealType: item.mealType,
            weekNumber: targetWeek,
          },
        },
        create: {
          hostelId: hostel.id,
          dayOfWeek: item.dayOfWeek,
          mealType: item.mealType,
          items: item.items,
          weekNumber: targetWeek,
        },
        update: {
          items: item.items,
        },
      });
    }

    return NextResponse.json({
      success: true,
      copiedCount: sourceItems.length,
      sourceWeek,
      targetWeek,
    });
  } catch (error: any) {
    console.error("Menu copy failed:", error);
    return NextResponse.json(
      { error: "Failed to copy menu: " + error.message },
      { status: 500 }
    );
  }
}

