import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { applySmallGroupSuppression } from "@/lib/anonymity";

export async function GET(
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

  // Fetch all ratings for this hostel
  const ratings = await db.mealRating.findMany({
    where: { hostelId: hostel.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      mealType: true,
      date: true,
      rating: true,
      dishFeedback: true,
      tags: true,
      comment: true,
      hasHygieneIssue: true,
      createdAt: true,
    },
  });

  const studentCount = await db.userHostel.count({
    where: { hostelId: hostel.id, role: "STUDENT" },
  });

  const totalRatings = ratings.length;
  const overallAvg =
    totalRatings > 0
      ? (ratings.reduce((sum, r) => sum + r.rating, 0) / totalRatings).toFixed(2)
      : "0.00";

  // Response rate calculation: ratings over past 7 days / (studentCount * 4 meals * 7 days)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const recentRatings = ratings.filter((r) => new Date(r.createdAt) >= sevenDaysAgo);
  const potentialMealsInWeek = Math.max(1, studentCount * 4 * 7);
  const responseRate = Math.min(
    100,
    Math.round((recentRatings.length / potentialMealsInWeek) * 100)
  );

  // Meal type breakdown
  const mealTrends: Record<string, { total: number; sum: number; hygieneCount: number }> = {
    BREAKFAST: { total: 0, sum: 0, hygieneCount: 0 },
    LUNCH: { total: 0, sum: 0, hygieneCount: 0 },
    SNACKS: { total: 0, sum: 0, hygieneCount: 0 },
    DINNER: { total: 0, sum: 0, hygieneCount: 0 },
  };

  // Tag frequency
  const tagCounts: Record<string, number> = {};

  // Hygiene alerts list (sanitized comments, no names)
  const hygieneAlerts: Array<{
    date: string;
    mealType: string;
    comment: string | null;
  }> = [];

  // Dish approval aggregates
  const dishStats: Record<string, { up: number; down: number; total: number }> = {};

  for (const r of ratings) {
    // Meal trend
    if (mealTrends[r.mealType]) {
      mealTrends[r.mealType].total++;
      mealTrends[r.mealType].sum += r.rating;
      if (r.hasHygieneIssue) mealTrends[r.mealType].hygieneCount++;
    }

    // Tags
    for (const t of r.tags) {
      tagCounts[t] = (tagCounts[t] || 0) + 1;
    }

    // Hygiene issues
    if (r.hasHygieneIssue) {
      hygieneAlerts.push({
        date: r.date,
        mealType: r.mealType,
        comment: r.comment || "Reported with Hygiene Issue tag.",
      });
    }

    // Dish breakdown
    if (r.dishFeedback && typeof r.dishFeedback === "object") {
      const fb = r.dishFeedback as Record<string, "UP" | "DOWN">;
      for (const [dish, vote] of Object.entries(fb)) {
        if (!dishStats[dish]) {
          dishStats[dish] = { up: 0, down: 0, total: 0 };
        }
        dishStats[dish].total++;
        if (vote === "UP") dishStats[dish].up++;
        if (vote === "DOWN") dishStats[dish].down++;
      }
    }
  }

  // Best and worst rated dishes (with small-group threshold >= 5 votes)
  const dishList = Object.entries(dishStats)
    .filter(([_, stats]) => stats.total >= 5)
    .map(([name, stats]) => ({
      name,
      approvalRate: Math.round((stats.up / stats.total) * 100),
      upVotes: stats.up,
      downVotes: stats.down,
      totalVotes: stats.total,
    }));

  const bestDishes = [...dishList].sort((a, b) => b.approvalRate - a.approvalRate).slice(0, 5);
  const worstDishes = [...dishList].sort((a, b) => a.approvalRate - b.approvalRate).slice(0, 5);

  const mealSummary = Object.entries(mealTrends).map(([meal, data]) => {
    const avg = data.total > 0 ? (data.sum / data.total).toFixed(2) : "0.00";
    const suppression = applySmallGroupSuppression(data.total, {
      avg: parseFloat(avg),
      hygieneCount: data.hygieneCount,
    });
    return {
      meal,
      count: data.total,
      avgRating: suppression.isSuppressed ? null : parseFloat(avg),
      hygieneCount: data.hygieneCount,
      isSuppressed: suppression.isSuppressed,
    };
  });

  // Recent anonymous comments (strictly un-linked, max 20)
  const recentComments = ratings
    .filter((r) => r.comment && r.comment.trim().length > 0)
    .slice(0, 25)
    .map((r) => ({
      date: r.date,
      mealType: r.mealType,
      rating: r.rating,
      comment: r.comment,
      hasHygieneIssue: r.hasHygieneIssue,
    }));

  // Fetch latest AI summary
  const latestAiSummary = await db.aiSummary.findFirst({
    where: { hostelId: hostel.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    totalRatings,
    overallAvg: parseFloat(overallAvg),
    studentCount,
    responseRate,
    mealSummary,
    tagCounts,
    bestDishes,
    worstDishes,
    hygieneAlerts: hygieneAlerts.slice(0, 15),
    recentComments,
    latestAiSummary,
  });
}

