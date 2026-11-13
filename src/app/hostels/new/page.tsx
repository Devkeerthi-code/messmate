"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { DEFAULT_MEAL_TIMINGS } from "@/lib/time";
import { PlusCircle, Clock, AlertTriangle, ArrowRight } from "lucide-react";

export default function NewHostelPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  const [mealTimings, setMealTimings] = useState(DEFAULT_MEAL_TIMINGS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTimingChange = (
    meal: "breakfast" | "lunch" | "snacks" | "dinner",
    field: "start" | "end" | "ratingStart" | "ratingEnd",
    value: string
  ) => {
    setMealTimings((prev) => ({
      ...prev,
      [meal]: {
        ...prev[meal],
        [field]: value,
      },
    }));
  };

  const handleSlugAuto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setName(val);
    const autoSlug = val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    setSlug(autoSlug);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/hostels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug,
          logoUrl,
          mealTimings,
          adminName,
          adminEmail,
          adminPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create hostel");
      }

      router.push(`/h/${data.hostel.slug}`);
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Failed to create hostel");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
      <Navbar />

      <main className="max-w-2xl mx-auto px-4 py-8 flex-1 w-full">
        <div className="mb-6">
          <span className="sticker-badge bg-accent text-white px-2 py-0.5 text-xs -rotate-1">
            ONBOARDING
          </span>
          <h1 className="chunky-heading text-3xl sm:text-4xl text-[var(--text-main)] mt-1">
            SET UP A NEW HOSTEL MESS
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 font-mono">
            Any hostel or mess can be created in seconds. You become the admin, and students join with your generated invite code.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-950/50 border-2 border-red-600 p-3 mb-6 text-xs font-bold text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="brutal-card p-6 space-y-6">
          {/* Hostel Identity */}
          <div className="space-y-4">
            <h3 className="chunky-heading text-lg text-[var(--text-main)] border-b-2 border-[var(--border-ink)] pb-1">
              1. HOSTEL PROFILE
            </h3>

            <div>
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                Hostel / Mess Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={handleSlugAuto}
                placeholder="e.g. Brahmaputra Hostel — Block B"
                className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)]"
              />
            </div>

            <div>
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                Direct URL Slug (/h/[slug])
              </label>
              <div className="flex items-center">
                <span className="px-3 py-2.5 border-2 border-r-0 border-[var(--border-ink)] bg-[var(--surface-subtle)] font-mono text-xs text-[var(--text-muted)]">
                  /h/
                </span>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase())}
                  placeholder="brahmaputra"
                  className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)] font-mono"
                />
              </div>
            </div>
          </div>

          {/* Admin Credentials */}
          <div className="space-y-4">
            <h3 className="chunky-heading text-lg text-[var(--text-main)] border-b-2 border-[var(--border-ink)] pb-1">
              2. ADMIN ACCOUNT
            </h3>

            <div>
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                Your Name
              </label>
              <input
                type="text"
                required
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="e.g. Mess Secretary / Warden"
                className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@hostel.edu"
                  className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)]"
                />
              </div>

              <div>
                <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                  Admin Password
                </label>
                <input
                  type="password"
                  required
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)]"
                />
              </div>
            </div>
          </div>

          {/* Meal Timings & Rating Windows (All in IST) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] pb-1">
              <h3 className="chunky-heading text-lg text-[var(--text-main)]">
                3. MEAL TIMINGS & RATING WINDOWS (IST)
              </h3>
              <span className="text-[10px] font-mono font-bold text-accent">
                All times in IST
              </span>
            </div>

            {(["breakfast", "lunch", "snacks", "dinner"] as const).map((meal) => (
              <div
                key={meal}
                className="p-3 border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)] space-y-2"
              >
                <span className="font-bold text-xs uppercase tracking-wider text-[var(--text-main)] block">
                  {meal}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                  <div>
                    <label className="text-[9px] text-[var(--text-muted)] block uppercase">Serving Start</label>
                    <input
                      type="time"
                      value={mealTimings[meal].start}
                      onChange={(e) => handleTimingChange(meal, "start", e.target.value)}
                      className="w-full p-1 border border-[var(--border-ink)] bg-[var(--surface-card)] text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] text-[var(--text-muted)] block uppercase">Serving End</label>
                    <input
                      type="time"
                      value={mealTimings[meal].end}
                      onChange={(e) => handleTimingChange(meal, "end", e.target.value)}
                      className="w-full p-1 border border-[var(--border-ink)] bg-[var(--surface-card)] text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] text-[var(--text-muted)] block uppercase">Rating Window Opens</label>
                    <input
                      type="time"
                      value={mealTimings[meal].ratingStart}
                      onChange={(e) => handleTimingChange(meal, "ratingStart", e.target.value)}
                      className="w-full p-1 border border-[var(--border-ink)] bg-[var(--surface-card)] text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] text-[var(--text-muted)] block uppercase">Rating Window Closes</label>
                    <input
                      type="time"
                      value={mealTimings[meal].ratingEnd}
                      onChange={(e) => handleTimingChange(meal, "ratingEnd", e.target.value)}
                      className="w-full p-1 border border-[var(--border-ink)] bg-[var(--surface-card)] text-xs"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-accent text-white font-mono text-xs font-bold uppercase tracking-wider brutal-btn flex items-center justify-center gap-2"
          >
            <span>{loading ? "Initializing Hostel..." : "Create Hostel & Start Mess"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </main>
    </div>
  );
}

