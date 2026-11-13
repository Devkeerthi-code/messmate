import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { generateWeeklyCommentSummary } from "@/lib/gemini";
import { getISTNow } from "@/lib/time";
import { trackUsageMetric } from "@/lib/usage";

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
        { error: "Forbidden: Committee access required to generate AI summaries." },
        { status: 403 }
      );
    }

    // Pull comments from the past 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const ratingsWithComments = await db.mealRating.findMany({
      where: {
        hostelId: hostel.id,
        comment: { not: null },
        createdAt: { gte: sevenDaysAgo },
      },
      select: { comment: true },
    });

    const comments = ratingsWithComments
      .map((r) => r.comment)
      .filter((c): c is string => typeof c === "string" && c.trim().length > 0);

    const { date: todayDate } = getISTNow();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);
    const weekStartDate = startDate.toISOString().split("T")[0];

    // Call Gemini API safely
    const summaryResult = await generateWeeklyCommentSummary(comments, hostel.name);

    // Save summary in AiSummary table
    const saved = await db.aiSummary.upsert({
      where: {
        hostelId_weekStartDate: {
          hostelId: hostel.id,
          weekStartDate,
        },
      },
      create: {
        hostelId: hostel.id,
        weekStartDate,
        weekEndDate: todayDate,
        summaryText: summaryResult.summaryText,
        themes: summaryResult.themes as any,
      },
      update: {
        summaryText: summaryResult.summaryText,
        themes: summaryResult.themes as any,
      },
    });

    await trackUsageMetric("AI_SUMMARY_GENERATED", hostel.id, {
      commentsCount: comments.length,
    });

    return NextResponse.json({
      success: true,
      summary: saved,
      commentsCount: comments.length,
    });
  } catch (error: any) {
    console.error("AI summary error:", error);
    return NextResponse.json(
      { error: "Failed to generate AI summary: " + error.message },
      { status: 500 }
    );
  }
}

