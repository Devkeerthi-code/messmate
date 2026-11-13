import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { CommitteeDashboardClient } from "@/components/CommitteeDashboardClient";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { applySmallGroupSuppression } from "@/lib/anonymity";
import { Shield, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CommitteePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const hostel = await db.hostel.findUnique({
    where: { slug: slug.toLowerCase() },
  });

  if (!hostel) notFound();

  const session = await getSession();
  if (!session) {
    redirect(`/login?callbackUrl=/h/${hostel.slug}/committee`);
  }

  const membership = await db.userHostel.findUnique({
    where: {
      hostelId_userId: {
        hostelId: hostel.id,
        userId: session.userId,
      },
    },
  });

  const isAuthorized =
    membership?.role === "ADMIN" ||
    membership?.role === "COMMITTEE" ||
    session.isPlatformAdmin;

  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
        <Navbar user={{ name: session.name, email: session.email, hostelSlug: hostel.slug, hostelName: hostel.name }} />
        <main className="max-w-md mx-auto my-auto p-6 text-center">
          <div className="brutal-card p-6">
            <Shield className="w-10 h-10 text-red-500 mx-auto mb-2" />
            <h2 className="chunky-heading text-xl text-[var(--text-main)]">
              ACCESS RESTRICTED
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-2 mb-4">
              You must be a Committee Member or Hostel Admin of {hostel.name} to view food analytics and post kitchen actions.
            </p>
            <Link
              href={`/h/${hostel.slug}`}
              className="px-4 py-2 bg-accent text-white font-mono text-xs font-bold uppercase brutal-btn"
            >
              Return to Student Portal
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // Fetch initial analytics data
  const ratings = await db.mealRating.findMany({
    where: { hostelId: hostel.id },
    orderBy: { createdAt: "desc" },
  });

  const studentCount = await db.userHostel.count({
    where: { hostelId: hostel.id, role: "STUDENT" },
  });

  const totalRatings = ratings.length;
  const overallAvg =
    totalRatings > 0
      ? (ratings.reduce((sum, r) => sum + r.rating, 0) / totalRatings).toFixed(2)
      : "0.00";

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const recentRatings = ratings.filter((r) => new Date(r.createdAt) >= sevenDaysAgo);
  const potentialMealsInWeek = Math.max(1, studentCount * 4 * 7);
  const responseRate = Math.min(
    100,
    Math.round((recentRatings.length / potentialMealsInWeek) * 100)
  );

  const mealTrends: Record<string, { total: number; sum: number; hygieneCount: number }> = {
    BREAKFAST: { total: 0, sum: 0, hygieneCount: 0 },
    LUNCH: { total: 0, sum: 0, hygieneCount: 0 },
    SNACKS: { total: 0, sum: 0, hygieneCount: 0 },
    DINNER: { total: 0, sum: 0, hygieneCount: 0 },
  };

  const tagCounts: Record<string, number> = {};
  const hygieneAlerts: Array<{ date: string; mealType: string; comment: string | null }> = [];
  const dishStats: Record<string, { up: number; down: number; total: number }> = {};

  for (const r of ratings) {
    if (mealTrends[r.mealType]) {
      mealTrends[r.mealType].total++;
      mealTrends[r.mealType].sum += r.rating;
      if (r.hasHygieneIssue) mealTrends[r.mealType].hygieneCount++;
    }

    for (const t of r.tags) {
      tagCounts[t] = (tagCounts[t] || 0) + 1;
    }

    if (r.hasHygieneIssue) {
      hygieneAlerts.push({
        date: r.date,
        mealType: r.mealType,
        comment: r.comment || "Reported with Hygiene Issue tag.",
      });
    }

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

  const mealSummary = Object.entries(mealTrends).map(([meal, d]) => {
    const avg = d.total > 0 ? (d.sum / d.total).toFixed(2) : "0.00";
    const suppression = applySmallGroupSuppression(d.total, {
      avg: parseFloat(avg),
      hygieneCount: d.hygieneCount,
    });
    return {
      meal,
      count: d.total,
      avgRating: suppression.isSuppressed ? null : parseFloat(avg),
      hygieneCount: d.hygieneCount,
      isSuppressed: suppression.isSuppressed,
    };
  });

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

  const latestAiSummary = await db.aiSummary.findFirst({
    where: { hostelId: hostel.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
      <Navbar
        user={{
          name: session.name,
          email: session.email,
          role: membership?.role,
          hostelSlug: hostel.slug,
          hostelName: hostel.name,
        }}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex-1 w-full space-y-6">
        <div>
          <Link
            href={`/h/${hostel.slug}`}
            className="text-xs font-mono font-bold text-[var(--text-muted)] hover:text-accent flex items-center gap-1.5 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {hostel.name} Student View</span>
          </Link>
          <div className="flex items-center gap-2 mb-1">
            <span className="sticker-badge bg-accent text-white px-2 py-0.5 text-xs -rotate-1">
              COMMITTEE INTELLIGENCE
            </span>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              {hostel.name} · Invite Code: {hostel.inviteCode}
            </span>
          </div>
          <h1 className="chunky-heading text-3xl sm:text-5xl text-[var(--text-main)]">
            KITCHEN ACTION DASHBOARD
          </h1>
        </div>

        <CommitteeDashboardClient
          hostel={{
            id: hostel.id,
            name: hostel.name,
            slug: hostel.slug,
            inviteCode: hostel.inviteCode,
          }}
          initialData={{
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
            latestAiSummary: latestAiSummary
              ? {
                summaryText: latestAiSummary.summaryText,
                themes: latestAiSummary.themes,
                weekStartDate: latestAiSummary.weekStartDate,
                weekEndDate: latestAiSummary.weekEndDate,
                createdAt: latestAiSummary.createdAt.toISOString(),
              }
              : null,
          }}
        />
      </main>
    </div>
  );
}

