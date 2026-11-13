import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession, hashPassword, signSessionToken, COOKIE_NAME } from "@/lib/auth";
import { DEFAULT_MEAL_TIMINGS } from "@/lib/time";
import { trackUsageMetric } from "@/lib/usage";

const createHostelSchema = z.object({
  name: z.string().min(3, "Hostel name must be at least 3 characters"),
  slug: z
    .string()
    .min(3, "Slug must be at least 3 characters")
    .regex(/^[a-z0-9-]+$/, "Slug must only contain lowercase letters, numbers, and dashes"),
  logoUrl: z.string().optional(),
  mealTimings: z.any().optional(),
  // If not logged in, admin credentials
  adminName: z.string().optional(),
  adminEmail: z.string().email().optional(),
  adminPassword: z.string().min(6).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createHostelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const { name, slug, logoUrl, mealTimings, adminName, adminEmail, adminPassword } = parsed.data;

    // Check slug uniqueness
    const existingHostel = await db.hostel.findUnique({
      where: { slug: slug.toLowerCase() },
    });

    if (existingHostel) {
      return NextResponse.json(
        { error: "A hostel with this URL slug already exists. Please choose another." },
        { status: 400 }
      );
    }

    let session = await getSession();
    let userId = session?.userId;
    let userEmail = session?.email;
    let userName = session?.name;

    if (!userId) {
      if (!adminEmail || !adminPassword || !adminName) {
        return NextResponse.json(
          { error: "Admin account details (name, email, password) are required to create a hostel." },
          { status: 400 }
        );
      }

      let existingUser = await db.user.findUnique({
        where: { email: adminEmail.toLowerCase() },
      });

      if (!existingUser) {
        const passwordHash = await hashPassword(adminPassword);
        existingUser = await db.user.create({
          data: {
            name: adminName,
            email: adminEmail.toLowerCase(),
            passwordHash,
          },
        });
      }

      userId = existingUser.id;
      userEmail = existingUser.email;
      userName = existingUser.name;
    }

    // Generate unique 6-character invite code e.g. CAUV-82
    const baseCode = slug.substring(0, 4).toUpperCase();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const inviteCode = `${baseCode}-${randomSuffix}`;

    // Create hostel & assign user as ADMIN
    const hostel = await db.hostel.create({
      data: {
        name,
        slug: slug.toLowerCase(),
        inviteCode,
        logoUrl: logoUrl || null,
        mealTimings: mealTimings || (DEFAULT_MEAL_TIMINGS as any),
        users: {
          create: {
            userId: userId!,
            role: "ADMIN",
            rollNumber: "ADMIN-01",
          },
        },
      },
    });

    // Populate initial default menu for demonstration
    const days = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
    const mealTemplates: Record<string, string[]> = {
      BREAKFAST: ["Poha", "Boiled Egg / Sprouts", "Sambhar", "Filter Coffee", "Banana"],
      LUNCH: ["Steamed Rice", "Dal Tadka", "Paneer Butter Masala", "Phulka Roti", "Curd"],
      SNACKS: ["Samosa", "Mint Chutney", "Masala Chai", "Biscuits"],
      DINNER: ["Jeera Rice", "Rajma Masala", "Aloo Gobi", "Chapati", "Gulab Jamun"],
    };

    const initialMenuData: any[] = [];
    for (const day of days) {
      for (const [meal, items] of Object.entries(mealTemplates)) {
        initialMenuData.push({
          hostelId: hostel.id,
          dayOfWeek: day as any,
          mealType: meal as any,
          items,
          weekNumber: 1,
        });
      }
    }

    await db.menuItem.createMany({
      data: initialMenuData,
      skipDuplicates: true,
    });

    await trackUsageMetric("HOSTEL_CREATED", hostel.id, { name, slug });

    // Issue updated session token with new hostel context
    const token = await signSessionToken({
      userId: userId!,
      email: userEmail!,
      name: userName!,
      isPlatformAdmin: session?.isPlatformAdmin || false,
      hostelId: hostel.id,
      role: "ADMIN",
      rollNumber: "ADMIN-01",
    });

    const response = NextResponse.json({
      success: true,
      hostel: {
        id: hostel.id,
        name: hostel.name,
        slug: hostel.slug,
        inviteCode: hostel.inviteCode,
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
    console.error("Hostel creation failed:", error);
    return NextResponse.json(
      { error: "Failed to create hostel: " + error.message },
      { status: 500 }
    );
  }
}

