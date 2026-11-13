import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { trackUsageMetric } from "@/lib/usage";

const createActionSchema = z.object({
  studentFeedback: z.string().min(3, "Student feedback summary is required"),
  actionTaken: z.string().min(3, "Action taken description is required"),
  category: z.string().default("General"),
  status: z.enum(["IN_PROGRESS", "RESOLVED"]).default("RESOLVED"),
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

  const actions = await db.actionItem.findMany({
    where: { hostelId: hostel.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ actions });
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
        { error: "Forbidden: Committee access required." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = createActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      );
    }

    const { studentFeedback, actionTaken, category, status } = parsed.data;

    const actionItem = await db.actionItem.create({
      data: {
        hostelId: hostel.id,
        studentFeedback,
        actionTaken,
        category,
        status,
      },
    });

    await trackUsageMetric("ACTION_ITEM_POSTED", hostel.id, { category });

    return NextResponse.json({ success: true, action: actionItem });
  } catch (error: any) {
    console.error("Action creation failed:", error);
    return NextResponse.json(
      { error: "Failed to post action." },
      { status: 500 }
    );
  }
}

