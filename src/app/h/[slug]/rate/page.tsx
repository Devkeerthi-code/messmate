import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { RatingFlow } from "@/components/RatingFlow";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getISTNow, MealTypeString, isRatingEditable } from "@/lib/time";
import { computeMealVoterHash } from "@/lib/anonymity";
import { Shield, ArrowLeft, Lock, Info } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function RateMealPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ meal?: string; date?: string }>;
}) {
  const { slug } = await params;
  const { meal: mealParam, date: dateParam } = await searchParams;

  const hostel = await db.hostel.findUnique({
    where: { slug: slug.toLowerCase() },
  });

  if (!hostel) notFound();

  const session = await getSession();
  if (!session) {
    redirect(`/login?callbackUrl=/h/${hostel.slug}/rate?meal=${mealParam || "LUNCH"}`);
  }

  const { date: todayDate, dayOfWeek: currentDay } = getISTNow();
  const date = dateParam || todayDate;
  const mealType = (mealParam?.toUpperCase() || "LUNCH") as MealTypeString;

  // Fetch dishes for this meal
  const menuItem = await db.menuItem.findFirst({
    where: {
      hostelId: hostel.id,
      dayOfWeek: currentDay as any,
      mealType: mealType as any,
    },
  });

  const dishes = menuItem?.items || ["Standard Meal Plate", "Dal", "Rice", "Chapati", "Curd"];

  // Check if current user has an existing rating for this meal
  const voterHash = computeMealVoterHash(session.userId, hostel.id, mealType, date);
  const existing = await db.mealRating.findUnique({
    where: {
      hostelId_mealType_date_voterHash: {
        hostelId: hostel.id,
        mealType: mealType as any,
        date,
        voterHash,
      },
    },
  });

  const existingRating = existing
    ? {
        id: existing.id,
        rating: existing.rating,
        dishFeedback: (existing.dishFeedback as Record<string, "UP" | "DOWN">) || {},
        tags: existing.tags,
        comment: existing.comment || undefined,
        createdAt: existing.createdAt.toISOString(),
        isEditable: isRatingEditable(existing.createdAt),
      }
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
      <Navbar
        user={{
          name: session.name,
          email: session.email,
          hostelSlug: hostel.slug,
          hostelName: hostel.name,
        }}
      />

      <main className="max-w-2xl mx-auto px-4 py-8 flex-1 w-full">
        <div className="mb-6">
          <Link
            href={`/h/${hostel.slug}`}
            className="text-xs font-mono font-bold text-[var(--text-muted)] hover:text-accent flex items-center gap-1.5 mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {hostel.name} Menu</span>
          </Link>
          <div className="flex items-center gap-2 mb-1">
            <span className="sticker-badge bg-accent text-white px-2 py-0.5 text-xs -rotate-1">
              FAST FEEDBACK
            </span>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              {mealType} · {date}
            </span>
          </div>
          <h1 className="chunky-heading text-3xl sm:text-4xl text-[var(--text-main)]">
            RATE YOUR MEAL
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
            Takes under 10 seconds. Walk out of the dining hall, tap your thumb, and make mess food better.
          </p>
        </div>

        {/* Anonymity Assurance Banner */}
        <div className="p-3 bg-[var(--surface-subtle)] border-2 border-[var(--border-ink)] mb-6 flex items-start gap-3 text-xs">
          <Lock className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
          <div className="text-[11px] text-[var(--text-muted)] leading-relaxed">
            <strong className="text-[var(--text-main)]">100% Cryptographic Anonymity:</strong> Your rating is stored with a one-way HMAC hash (<code className="font-mono text-[10px] text-accent">HMAC(SECRET, user_id + meal_id)</code>). No roll numbers, names, or user IDs are stored with your rating in the database.
          </div>
        </div>

        {/* Rating Flow Card */}
        <RatingFlow
          hostelSlug={hostel.slug}
          mealType={mealType}
          date={date}
          dishes={dishes}
          existingRating={existingRating}
        />
      </main>
    </div>
  );
}

