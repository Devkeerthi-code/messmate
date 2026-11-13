import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { TickerStrip } from "@/components/TickerStrip";
import { MealShelf, MealTrayInfo } from "@/components/MealShelf";
import { PollCard } from "@/components/PollCard";
import { ActionFeed } from "@/components/ActionFeed";
import { PushSubscriber } from "@/components/PushSubscriber";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getISTNow, isRatingWindowOpen, HostelMealTimings, DEFAULT_MEAL_TIMINGS, MealTypeString, DayOfWeekString } from "@/lib/time";
import { computeMealVoterHash, computePollVoterHash } from "@/lib/anonymity";
import {
  Calendar,
  Clock,
  Sparkles,
  LayoutDashboard,
  ShieldCheck,
  Share2,
  AlertTriangle,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HostelHomePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const hostel = await db.hostel.findUnique({
    where: { slug: slug.toLowerCase() },
    include: {
      polls: {
        where: { isActive: true },
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { votes: true },
      },
      actions: {
        orderBy: { createdAt: "desc" },
        take: 6,
      },
    },
  });

  if (!hostel) notFound();

  if (hostel.status === "SUSPENDED") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[var(--bg-canvas)] text-center">
        <div className="brutal-card p-8 max-w-md">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-3" />
          <h2 className="chunky-heading text-2xl text-[var(--text-main)] mb-2">
            HOSTEL SUSPENDED
          </h2>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            This hostel has been temporarily deactivated by the platform administrator.
          </p>
          <Link href="/" className="px-4 py-2 bg-accent text-white font-mono text-xs font-bold uppercase brutal-btn">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  const session = await getSession();

  let user = null;
  let isMember = false;
  let userRole: "ADMIN" | "COMMITTEE" | "STUDENT" | undefined = undefined;

  if (session) {
    const membership = await db.userHostel.findUnique({
      where: {
        hostelId_userId: {
          hostelId: hostel.id,
          userId: session.userId,
        },
      },
    });

    userRole = membership?.role;
    isMember = !!membership;

    user = {
      name: session.name,
      email: session.email,
      role: membership?.role,
      hostelSlug: hostel.slug,
      hostelName: hostel.name,
    };
  }

  const { date: todayDate, dayOfWeek: currentDay } = getISTNow();
  const timings: HostelMealTimings =
    (hostel.mealTimings as unknown as HostelMealTimings) || DEFAULT_MEAL_TIMINGS;

  // Fetch today's menu items
  const menuItems = await db.menuItem.findMany({
    where: { hostelId: hostel.id },
  });

  const mealTypes: MealTypeString[] = ["BREAKFAST", "LUNCH", "SNACKS", "DINNER"];

  // Compute trays for today
  const trays: MealTrayInfo[] = [];

  for (const mealType of mealTypes) {
    const item = menuItems.find(
      (m) => m.dayOfWeek === currentDay && m.mealType === mealType
    );
    const timing = timings[mealType.toLowerCase() as keyof HostelMealTimings];
    const windowStatus = isRatingWindowOpen(mealType, timings);

    let userRated = false;
    let userRating = undefined;

    if (session) {
      const voterHash = computeMealVoterHash(session.userId, hostel.id, mealType, todayDate);
      const existing = await db.mealRating.findUnique({
        where: {
          hostelId_mealType_date_voterHash: {
            hostelId: hostel.id,
            mealType,
            date: todayDate,
            voterHash,
          },
        },
      });

      if (existing) {
        userRated = true;
        userRating = existing.rating;
      }
    }

    trays.push({
      mealType,
      timing: `${timing.start} - ${timing.end}`,
      ratingWindow: `${timing.ratingStart} - ${timing.ratingEnd}`,
      isOpen: windowStatus.isOpen,
      dishes: item?.items || [],
      userRated,
      userRating,
    });
  }

  // Active poll formatting
  let activePollData = null;
  const activePoll = hostel.polls[0];
  if (activePoll) {
    const rawOptions = (activePoll.options as Array<{ id: string; label: string }>) || [];
    const voteCounts: Record<string, number> = {};
    for (const v of activePoll.votes) {
      voteCounts[v.optionId] = (voteCounts[v.optionId] || 0) + 1;
    }

    let userVotedOptionId = null;
    if (session) {
      const userHash = computePollVoterHash(session.userId, activePoll.id);
      const userVote = activePoll.votes.find((v) => v.voterHash === userHash);
      if (userVote) userVotedOptionId = userVote.optionId;
    }

    const optionsWithCounts = rawOptions.map((opt) => ({
      ...opt,
      votesCount: voteCounts[opt.id] || 0,
    }));

    activePollData = {
      id: activePoll.id,
      title: activePoll.title,
      description: activePoll.description,
      options: optionsWithCounts,
      closesAt: activePoll.closesAt.toISOString(),
      isActive: activePoll.isActive && new Date(activePoll.closesAt) > new Date(),
      totalVotes: activePoll.votes.length,
      userVotedOptionId,
    };
  }

  // Days list for weekly menu tabs
  const daysList: DayOfWeekString[] = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
      <Navbar user={user} />
      <TickerStrip />

      {/* Committee banner */}
      {(userRole === "ADMIN" || userRole === "COMMITTEE") && (
        <div className="bg-accent text-white px-4 py-2 border-b-2 border-[var(--border-ink)] flex items-center justify-between text-xs font-mono font-bold">
          <div className="flex items-center gap-2">
            <LayoutDashboard className="w-4 h-4" />
            <span>You have Committee access for {hostel.name}</span>
          </div>
          <Link
            href={`/h/${hostel.slug}/committee`}
            className="underline hover:text-amber-100 flex items-center gap-1"
          >
            Open Committee Dashboard ➔
          </Link>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex-1 w-full space-y-10">
        {/* Hostel Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b-2 border-[var(--border-ink)] gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="sticker-badge bg-accent text-white px-2 py-0.5 text-xs -rotate-1">
                HOSTEL MESS PORTAL
              </span>
              <span className="text-xs font-mono font-bold text-[var(--text-muted)]">
                Invite Code: <span className="text-[var(--text-main)]">{hostel.inviteCode}</span>
              </span>
            </div>
            <h1 className="chunky-heading text-3xl sm:text-5xl text-[var(--text-main)]">
              {hostel.name}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 font-mono">
              Today: {todayDate} ({currentDay}) · Indian Standard Time (IST)
            </p>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-2">
            <PushSubscriber hostelSlug={hostel.slug} />
            {!isMember && (
              <Link
                href={`/join?hostel=${hostel.slug}&code=${hostel.inviteCode}`}
                className="px-3 py-1.5 text-xs font-mono font-bold uppercase tracking-wider bg-accent text-white brutal-btn"
              >
                Join This Hostel
              </Link>
            )}
          </div>
        </div>

        {/* SECTION 1: TODAY'S MEAL TRAYS (DRIFTING SHELF) */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Live Rating Windows
              </span>
              <h2 className="chunky-heading text-2xl text-[var(--text-main)]">
                TODAY'S COUNTERS
              </h2>
            </div>
            <span className="text-xs font-mono text-[var(--text-muted)] hidden sm:inline">
              Rate in under 10s · 100% Anonymous
            </span>
          </div>

          <MealShelf hostelSlug={hostel.slug} trays={trays} />
        </section>

        {/* SECTION 2: GRID OF POLL & ACTIONS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Sunday Menu Poll */}
          <section>
            <div className="mb-4">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Student Decision Arena
              </span>
              <h2 className="chunky-heading text-2xl text-[var(--text-main)]">
                WEEKLY MENU VOTE
              </h2>
            </div>
            {activePollData ? (
              <PollCard hostelSlug={hostel.slug} poll={activePollData} />
            ) : (
              <div className="brutal-card p-6 text-center text-[var(--text-muted)]">
                <p className="font-bold text-sm">No active poll right now.</p>
                <p className="text-xs mt-1">The committee posts polls for Sunday specials.</p>
              </div>
            )}
          </section>

          {/* "You Said, We Did" Feed */}
          <section>
            <div className="mb-4">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Kitchen Accountability
              </span>
              <h2 className="chunky-heading text-2xl text-[var(--text-main)]">
                YOU SAID, WE DID
              </h2>
            </div>
            <ActionFeed
              actions={hostel.actions.map((a) => ({
                id: a.id,
                studentFeedback: a.studentFeedback,
                actionTaken: a.actionTaken,
                status: a.status,
                category: a.category,
                createdAt: a.createdAt.toISOString(),
              }))}
            />
          </section>
        </div>

        {/* SECTION 3: FULL WEEKLY MENU EXPLORER */}
        <section className="pt-8 border-t-2 border-[var(--border-ink)]">
          <div className="mb-6">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Scheduled Spread
            </span>
            <h2 className="chunky-heading text-2xl text-[var(--text-main)]">
              WEEKLY MENU SCHEDULE
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-4">
            {daysList.map((day) => {
              const isToday = day === currentDay;
              return (
                <div
                  key={day}
                  className={`brutal-card p-3 flex flex-col justify-between ${
                    isToday ? "border-accent ring-2 ring-accent" : ""
                  }`}
                >
                  <div className="border-b-2 border-[var(--border-ink)] pb-2 mb-2 flex items-center justify-between">
                    <span className="font-mono text-xs font-bold uppercase text-[var(--text-main)]">
                      {day.substring(0, 3)}
                    </span>
                    {isToday && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 bg-accent text-white uppercase">
                        Today
                      </span>
                    )}
                  </div>

                  <div className="space-y-3 text-xs">
                    {mealTypes.map((meal) => {
                      const item = menuItems.find(
                        (m) => m.dayOfWeek === day && m.mealType === meal
                      );
                      return (
                        <div key={meal}>
                          <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase block font-bold">
                            {meal.substring(0, 1) + meal.substring(1).toLowerCase()}
                          </span>
                          <p className="text-[11px] font-medium text-[var(--text-main)] line-clamp-2">
                            {item?.items?.join(", ") || "—"}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

