import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { TickerStrip } from "@/components/TickerStrip";
import { MealShelf, MealTrayInfo } from "@/components/MealShelf";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getGlobalUsageStats } from "@/lib/usage";
import {
  ArrowRight,
  ShieldCheck,
  Zap,
  Vote,
  Sparkles,
  UtensilsCrossed,
  CheckCircle2,
  Clock,
  Layers,
  TrendingUp,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSession();

  let user = null;
  if (session) {
    const dbUser = await db.user.findUnique({
      where: { id: session.userId },
      include: {
        hostels: { include: { hostel: true } },
      },
    });

    if (dbUser) {
      const membership = session.hostelId
        ? dbUser.hostels.find((h) => h.hostelId === session.hostelId) || dbUser.hostels[0]
        : dbUser.hostels[0];

      user = {
        name: dbUser.name,
        email: dbUser.email,
        role: membership?.role,
        hostelSlug: membership?.hostel?.slug,
        hostelName: membership?.hostel?.name,
      };
    }
  }

  // Fetch demo hostel to show live drifting tray shelf
  const demoHostel = await db.hostel.findUnique({
    where: { slug: "cauvery" },
  });

  const demoTrays: MealTrayInfo[] = [
    {
      mealType: "BREAKFAST",
      timing: "07:30 - 09:30",
      ratingWindow: "07:30 - 10:30",
      isOpen: false,
      dishes: ["Masala Dosa", "Coconut Chutney", "Sambar", "Filter Coffee"],
      userRated: true,
      userRating: 4,
    },
    {
      mealType: "LUNCH",
      timing: "12:30 - 14:30",
      ratingWindow: "12:30 - 15:30",
      isOpen: true,
      dishes: ["Paneer Butter Masala", "Dal Tadka", "Steamed Rice", "Phulka Roti", "Curd"],
    },
    {
      mealType: "SNACKS",
      timing: "17:00 - 18:30",
      ratingWindow: "17:00 - 19:30",
      isOpen: false,
      dishes: ["Crispy Samosa", "Mint Chutney", "Adrak Chai"],
    },
    {
      mealType: "DINNER",
      timing: "19:30 - 21:30",
      ratingWindow: "19:30 - 22:30",
      isOpen: false,
      dishes: ["Veg Biryani", "Mirchi Ka Salan", "Boondi Raita", "Gulab Jamun"],
    },
  ];

  const stats = await getGlobalUsageStats();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
      <Navbar user={user} />
      <TickerStrip />

      <main className="flex-1">
        {/* HERO SECTION with Bucks Sauce Chunky Display Headline */}
        <section className="pt-12 pb-16 sm:pt-20 sm:pb-24 px-4 sm:px-6 max-w-7xl mx-auto border-b-2 border-[var(--border-ink)]">
          <div className="max-w-4xl">
            {/* Playful Hand-drawn Sticky annotation */}
            <div className="flex items-center gap-3 mb-6">
              <span className="sticker-badge bg-accent text-white px-3 py-1 text-xs -rotate-2">
                College Mess Revolution
              </span>
              <span className="handwritten text-accent text-xl">
                ★ 10-second rating · 100% anonymous
              </span>
            </div>

            {/* Chunky Display Heading */}
            <h1 className="chunky-heading text-4xl sm:text-6xl md:text-7xl lg:text-8xl text-[var(--text-main)] mb-6">
              NO MORE COLD ROTIS & WHATSAPP RANTS.
            </h1>

            <p className="text-base sm:text-xl text-[var(--text-muted)] font-medium max-w-2xl mb-8 leading-relaxed">
              Mess feedback today is ignored registers and angry group chats.
              MessMate gives hostel committees real-time food analytics, live dish trends,
              weekly menu voting, and verifiable student anonymity.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/hostels/new"
                className="px-6 py-4 bg-accent text-white font-mono text-sm uppercase tracking-wider font-bold brutal-btn flex items-center gap-2"
              >
                <span>Set Up Your Hostel</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/h/cauvery"
                className="px-6 py-4 bg-[var(--surface-card)] text-[var(--text-main)] font-mono text-sm uppercase tracking-wider font-bold brutal-btn flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-accent" />
                <span>Open Cauvery Demo</span>
              </Link>
              <Link
                href="/join"
                className="px-5 py-4 border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)] text-[var(--text-main)] font-mono text-sm uppercase tracking-wider font-bold hover:bg-[var(--surface-card)]"
              >
                Join with Code
              </Link>
            </div>
          </div>
        </section>

        {/* DRIFTING MEAL SHELF SECTION */}
        <section className="py-12 px-4 sm:px-6 max-w-7xl mx-auto border-b-2 border-[var(--border-ink)]">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="sticker-badge bg-[var(--border-ink)] text-white px-2 py-0.5 text-xs rotate-1">
                  Today's Live Counters
                </span>
                <span className="handwritten text-accent text-lg">
                  sideways drift shelf ➔
                </span>
              </div>
              <h2 className="chunky-heading text-2xl sm:text-3xl text-[var(--text-main)] mt-1">
                MEALS ON THE SHELF
              </h2>
            </div>
            <Link
              href="/h/cauvery"
              className="text-xs font-mono font-bold text-accent hover:underline flex items-center gap-1"
            >
              <span>View Full Weekly Menu</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <MealShelf hostelSlug="cauvery" trays={demoTrays} />
        </section>

        {/* 4-STEP "HOW IT WORKS" (Bucks Sauce Inspired Mechanics) */}
        <section id="how-it-works" className="py-16 px-4 sm:px-6 max-w-7xl mx-auto border-b-2 border-[var(--border-ink)]">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="sticker-badge bg-emerald-500 text-white px-3 py-1 text-xs -rotate-1 mb-2">
              Simple & Brutally Effective
            </span>
            <h2 className="chunky-heading text-3xl sm:text-5xl text-[var(--text-main)] mt-2">
              HOW MESSMATE WORKS
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-muted)] mt-2">
              From dirty mess tray to committee action in four friction-free steps.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Step 1 */}
            <div className="brutal-card p-6 flex flex-col justify-between">
              <div>
                <span className="chunky-heading text-4xl text-accent block mb-2">01</span>
                <h3 className="chunky-heading text-lg text-[var(--text-main)] mb-2">
                  EAT & SCAN
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Finish your meal, pull out your phone while returning your plate. Open your hostel's direct URL or tap the meal reminder push alert.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t-2 border-[var(--border-ink)] font-mono text-[10px] text-accent font-bold">
                TIMED IST WINDOWS
              </div>
            </div>

            {/* Step 2 */}
            <div className="brutal-card p-6 flex flex-col justify-between">
              <div>
                <span className="chunky-heading text-4xl text-accent block mb-2">02</span>
                <h3 className="chunky-heading text-lg text-[var(--text-main)] mb-2">
                  RATE IN 10 SECONDS
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  One-handed thumb flow: 1-5 overall vibe, quick thumbs up/down on specific dishes, and 1-tap tags like "Too Oily" or "Cold".
                </p>
              </div>
              <div className="mt-4 pt-3 border-t-2 border-[var(--border-ink)] font-mono text-[10px] text-accent font-bold">
                100% ONE-HANDED
              </div>
            </div>

            {/* Step 3 */}
            <div className="brutal-card p-6 flex flex-col justify-between">
              <div>
                <span className="chunky-heading text-4xl text-accent block mb-2">03</span>
                <h3 className="chunky-heading text-lg text-[var(--text-main)] mb-2">
                  CRYPTOGRAPHIC ANONYMITY
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Your rating stores an HMAC hash, NOT your user ID. The database itself cannot link your identity to your food rating. One vote per student enforced.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t-2 border-[var(--border-ink)] font-mono text-[10px] text-accent font-bold">
                ZERO IDENTITY LEAKS
              </div>
            </div>

            {/* Step 4 */}
            <div className="brutal-card p-6 flex flex-col justify-between">
              <div>
                <span className="chunky-heading text-4xl text-accent block mb-2">04</span>
                <h3 className="chunky-heading text-lg text-[var(--text-main)] mb-2">
                  YOU SAID, WE DID
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  The committee gets dish heatmaps, hygiene alerts, and Gemini AI summaries. They post concrete kitchen actions for students to see.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t-2 border-[var(--border-ink)] font-mono text-[10px] text-accent font-bold">
                TRANSPARENT ACCOUNTABILITY
              </div>
            </div>
          </div>
        </section>

        {/* DEMO HOSTELS SHOWCASE & MULTI-HOSTEL ISOLATION */}
        <section id="live-demo" className="py-16 px-4 sm:px-6 max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
            <div>
              <span className="sticker-badge bg-accent text-white px-3 py-1 text-xs rotate-1 mb-2">
                Multi-Hostel Architecture
              </span>
              <h2 className="chunky-heading text-3xl sm:text-4xl text-[var(--text-main)] mt-2">
                ISOLATED HOSTEL INSTANCES
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 max-w-xl">
                Every hostel runs in full isolation. Menus, ratings, and committee analytics from one hostel never bleed into another.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Demo Hostel 1: Cauvery */}
            <div className="brutal-card p-6 border-4 border-[var(--border-ink)]">
              <div className="flex items-center justify-between mb-4">
                <span className="sticker-badge bg-amber-500 text-white px-2 py-0.5 text-xs">
                  DEMO HOSTEL #1
                </span>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  Code: CAUV-2026
                </span>
              </div>
              <h3 className="chunky-heading text-2xl text-[var(--text-main)] mb-2">
                Cauvery Hostel — Tech Campus
              </h3>
              <p className="text-xs text-[var(--text-muted)] mb-4">
                Large engineering hostel with 420 residents. Active Sunday special poll (Biryani vs Chole Bhature), live ratings, and resolved hygiene action items.
              </p>
              <div className="flex items-center gap-3">
                <Link
                  href="/h/cauvery"
                  className="px-4 py-2 bg-accent text-white text-xs font-bold font-mono uppercase brutal-btn"
                >
                  Enter Cauvery Portal ➔
                </Link>
                <Link
                  href="/h/cauvery/committee"
                  className="px-4 py-2 border-2 border-[var(--border-ink)] text-xs font-bold font-mono uppercase bg-[var(--surface-subtle)] hover:bg-[var(--surface-card)]"
                >
                  Committee View
                </Link>
              </div>
            </div>

            {/* Demo Hostel 2: Ganga */}
            <div className="brutal-card p-6 border-4 border-[var(--border-ink)]">
              <div className="flex items-center justify-between mb-4">
                <span className="sticker-badge bg-blue-600 text-white px-2 py-0.5 text-xs">
                  DEMO HOSTEL #2 (ISOLATION PROOF)
                </span>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  Code: GANG-2026
                </span>
              </div>
              <h3 className="chunky-heading text-2xl text-[var(--text-main)] mb-2">
                Ganga Hostel — Science Block
              </h3>
              <p className="text-xs text-[var(--text-muted)] mb-4">
                Separate residential hostel with independent catering vendor, distinct meal timings, and isolated feedback ratings demonstrating multi-tenant isolation.
              </p>
              <div className="flex items-center gap-3">
                <Link
                  href="/h/ganga"
                  className="px-4 py-2 bg-[var(--border-ink)] text-white text-xs font-bold font-mono uppercase brutal-btn"
                >
                  Enter Ganga Portal ➔
                </Link>
                <Link
                  href="/h/ganga/committee"
                  className="px-4 py-2 border-2 border-[var(--border-ink)] text-xs font-bold font-mono uppercase bg-[var(--surface-subtle)] hover:bg-[var(--surface-card)]"
                >
                  Committee View
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* STATS BANNER (Usage tracking per CLAUDE.md) */}
        <section className="bg-[var(--surface-subtle)] py-12 border-t-2 border-[var(--border-ink)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              <div>
                <span className="chunky-heading text-3xl sm:text-5xl text-accent block">
                  {stats.totalRatings}+
                </span>
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Anonymous Ratings
                </span>
              </div>
              <div>
                <span className="chunky-heading text-3xl sm:text-5xl text-[var(--text-main)] block">
                  {stats.totalVotes}+
                </span>
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Menu Poll Votes
                </span>
              </div>
              <div>
                <span className="chunky-heading text-3xl sm:text-5xl text-accent block">
                  {stats.totalHostels}
                </span>
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Hostels Onboarded
                </span>
              </div>
              <div>
                <span className="chunky-heading text-3xl sm:text-5xl text-[var(--text-main)] block">
                  100%
                </span>
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Anonymity Preserved
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t-2 border-[var(--border-ink)] bg-[var(--surface-card)] py-8 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="chunky-heading text-xl text-[var(--text-main)]">
              MESSMATE
            </span>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              · Daily Mess Food Feedback & Kitchen Action Intelligence
            </span>
          </div>
          <div className="text-xs font-mono text-[var(--text-muted)]">
            Built for college messes. 100% Anonymized via HMAC-SHA256.
          </div>
        </div>
      </footer>
    </div>
  );
}

