import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getISTNow, DayOfWeekString, MealTypeString } from "@/lib/time";
import { trackUsageMetric } from "@/lib/usage";

const updateMenuSchema = z.object({
  dayOfWeek: z.enum([
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
  ]),
  mealType: z.enum(["BREAKFAST", "LUNCH", "SNACKS", "DINNER"]),
  items: z.array(z.string().min(1)),
  weekNumber: z.number().int().default(1),
});

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const hostel = await db.hostel.findUnique({
    where: { slug: slug.toLowerCase() },
  });

  if (!hostel) {
    return NextResponse.json({ error: "Hostel not found" }, { status: 404 });
  }

  const { dayOfWeek: currentDay } = getISTNow();

  const menuItems = await db.menuItem.findMany({
    where: { hostelId: hostel.id },
    orderBy: [{ dayOfWeek: "asc" }, { mealType: "asc" }],
  });

  // Group by day of week
  const weeklyMenu: Record<string, Record<string, string[]>> = {
    MONDAY: { BREAKFAST: [], LUNCH: [], SNACKS: [], DINNER: [] },
    TUESDAY: { BREAKFAST: [], LUNCH: [], SNACKS: [], DINNER: [] },
    WEDNESDAY: { BREAKFAST: [], LUNCH: [], SNACKS: [], DINNER: [] },
    THURSDAY: { BREAKFAST: [], LUNCH: [], SNACKS: [], DINNER: [] },
    FRIDAY: { BREAKFAST: [], LUNCH: [], SNACKS: [], DINNER: [] },
    SATURDAY: { BREAKFAST: [], LUNCH: [], SNACKS: [], DINNER: [] },
    SUNDAY: { BREAKFAST: [], LUNCH: [], SNACKS: [], DINNER: [] },
  };

  for (const item of menuItems) {
    if (weeklyMenu[item.dayOfWeek]) {
      weeklyMenu[item.dayOfWeek][item.mealType] = item.items;
    }
  }

  const todayMenu = weeklyMenu[currentDay] || {
    BREAKFAST: [],
    LUNCH: [],
    SNACKS: [],
    DINNER: [],
  };

  return NextResponse.json({
    currentDay,
    todayMenu,
    weeklyMenu,
  });
}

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
        { error: "Forbidden: Committee or Admin access required to update menu." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = updateMenuSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const { dayOfWeek, mealType, items, weekNumber } = parsed.data;

    const updated = await db.menuItem.upsert({
      where: {
        hostelId_dayOfWeek_mealType_weekNumber: {
          hostelId: hostel.id,
          dayOfWeek,
          mealType,
          weekNumber,
        },
      },
      create: {
        hostelId: hostel.id,
        dayOfWeek,
        mealType,
        items,
        weekNumber,
      },
      update: {
        items,
      },
    });

    await trackUsageMetric("MENU_UPDATED", hostel.id, { dayOfWeek, mealType });

    return NextResponse.json({ success: true, menuItem: updated });
  } catch (error: any) {
    console.error("Menu update failed:", error);
    return NextResponse.json(
      { error: "Failed to update menu." },
      { status: 500 }
    );
  }
}

