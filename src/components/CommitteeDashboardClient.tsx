"use client";

import React, { useState } from "react";
import {
  TrendingUp,
  AlertTriangle,
  Sparkles,
  Download,
  PlusCircle,
  Copy,
  CheckCircle,
  ThumbsUp,
  ThumbsDown,
  Layers,
  Utensils,
  Vote,
  RefreshCw,
  Clock,
  ShieldAlert,
} from "lucide-react";

interface CommitteeDashboardClientProps {
  hostel: {
    id: string;
    name: string;
    slug: string;
    inviteCode: string;
  };
  initialData: {
    totalRatings: number;
    overallAvg: number;
    studentCount: number;
    responseRate: number;
    mealSummary: Array<{
      meal: string;
      count: number;
      avgRating: number | null;
      hygieneCount: number;
      isSuppressed: boolean;
    }>;
    tagCounts: Record<string, number>;
    bestDishes: Array<{
      name: string;
      approvalRate: number;
      upVotes: number;
      downVotes: number;
      totalVotes: number;
    }>;
    worstDishes: Array<{
      name: string;
      approvalRate: number;
      upVotes: number;
      downVotes: number;
      totalVotes: number;
    }>;
    hygieneAlerts: Array<{
      date: string;
      mealType: string;
      comment: string | null;
    }>;
    recentComments: Array<{
      date: string;
      mealType: string;
      rating: number;
      comment: string | null;
      hasHygieneIssue: boolean;
    }>;
    latestAiSummary: {
      summaryText: string;
      themes: any;
      weekStartDate: string;
      weekEndDate: string;
      createdAt: string;
    } | null;
  };
}

export function CommitteeDashboardClient({
  hostel,
  initialData,
}: CommitteeDashboardClientProps) {
  const [data, setData] = useState(initialData);
  const [activeTab, setActiveTab] = useState<"ANALYTICS" | "ACTIONS" | "MENU" | "POLLS">("ANALYTICS");
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);

  // Form states for new action
  const [feedbackInput, setFeedbackInput] = useState("");
  const [actionInput, setActionInput] = useState("");
  const [actionCategory, setActionCategory] = useState("Taste & Recipe");
  const [actionSubmitting, setActionSubmitting] = useState(false);

  // Form states for new poll
  const [pollTitle, setPollTitle] = useState("");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [pollClosesAt, setPollClosesAt] = useState("");
  const [pollSubmitting, setPollSubmitting] = useState(false);

  // Menu editor states
  const [editDay, setEditDay] = useState("MONDAY");
  const [editMeal, setEditMeal] = useState("LUNCH");
  const [editDishes, setEditDishes] = useState("");
  const [menuSaving, setMenuSaving] = useState(false);
  const [copyingMenu, setCopyingMenu] = useState(false);

  const handleGenerateAiSummary = async () => {
    setGeneratingAi(true);
    setAiMessage(null);
    try {
      const res = await fetch(`/api/hostels/${hostel.slug}/committee/ai-summary`, {
        method: "POST",
      });
      const result = await res.json();
      if (res.ok) {
        setData((prev) => ({
          ...prev,
          latestAiSummary: result.summary,
        }));
        setAiMessage(`Generated successfully! Analyzed ${result.commentsCount} student comments.`);
      } else {
        throw new Error(result.error);
      }
    } catch (err: any) {
      setAiMessage("Failed to generate summary: " + err.message);
    } finally {
      setGeneratingAi(false);
    }
  };

  const handlePostAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionSubmitting(true);
    try {
      const res = await fetch(`/api/hostels/${hostel.slug}/actions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentFeedback: feedbackInput,
          actionTaken: actionInput,
          category: actionCategory,
          status: "RESOLVED",
        }),
      });
      if (res.ok) {
        setFeedbackInput("");
        setActionInput("");
        alert("Action posted to student home screen!");
      }
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    setPollSubmitting(true);
    try {
      const validOptions = pollOptions.filter((o) => o.trim().length > 0);
      const res = await fetch(`/api/hostels/${hostel.slug}/polls`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: pollTitle,
          options: validOptions,
          closesAt: pollClosesAt || new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        }),
      });
      if (res.ok) {
        setPollTitle("");
        setPollOptions(["", ""]);
        alert("Menu Poll created and live!");
      }
    } finally {
      setPollSubmitting(false);
    }
  };

  const handleSaveMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    setMenuSaving(true);
    try {
      const dishesArray = editDishes
        .split(",")
        .map((d) => d.trim())
        .filter(Boolean);

      const res = await fetch(`/api/hostels/${hostel.slug}/menu`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dayOfWeek: editDay,
          mealType: editMeal,
          items: dishesArray,
        }),
      });
      if (res.ok) {
        alert(`Menu updated for ${editDay} ${editMeal}!`);
        setEditDishes("");
      }
    } finally {
      setMenuSaving(false);
    }
  };

  const handleCopyMenu = async () => {
    if (!confirm("Copy last week's menu into this week?")) return;
    setCopyingMenu(true);
    try {
      const res = await fetch(`/api/hostels/${hostel.slug}/menu/copy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceWeek: 1, targetWeek: 2 }),
      });
      if (res.ok) {
        alert("Copied last week's full menu successfully!");
      }
    } finally {
      setCopyingMenu(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b-2 border-[var(--border-ink)]">
        <div className="flex items-center gap-2">
          {["ANALYTICS", "ACTIONS", "MENU", "POLLS"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`px-3 py-1.5 text-xs font-mono font-bold uppercase tracking-wider border-2 border-[var(--border-ink)] transition-all ${
                activeTab === tab
                  ? "bg-accent text-white shadow-brutal"
                  : "bg-[var(--surface-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <a
          href={`/api/hostels/${hostel.slug}/committee/export`}
          download
          className="px-3.5 py-1.5 text-xs font-mono font-bold uppercase tracking-wider bg-[var(--surface-card)] text-[var(--text-main)] border-2 border-[var(--border-ink)] shadow-brutalSm hover:bg-[var(--surface-subtle)] flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5 text-accent" />
          <span>Export CSV (Aggregates Only)</span>
        </a>
      </div>

      {activeTab === "ANALYTICS" && (
        <div className="space-y-8">
          {/* 4 Overview Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="brutal-card p-4">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                Total Ratings
              </span>
              <span className="chunky-heading text-3xl sm:text-4xl text-[var(--text-main)] mt-1 block">
                {data.totalRatings}
              </span>
              <span className="text-[10px] font-mono text-[var(--text-muted)] mt-1 block">
                100% Anonymous HMAC
              </span>
            </div>

            <div className="brutal-card p-4">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                Overall Average
              </span>
              <span className="chunky-heading text-3xl sm:text-4xl text-accent mt-1 block">
                {data.overallAvg}★
              </span>
              <span className="text-[10px] font-mono text-[var(--text-muted)] mt-1 block">
                Out of 5.0 rating scale
              </span>
            </div>

            <div className="brutal-card p-4">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                Response Rate
              </span>
              <span className="chunky-heading text-3xl sm:text-4xl text-emerald-600 dark:text-emerald-400 mt-1 block">
                {data.responseRate}%
              </span>
              <span className="text-[10px] font-mono text-[var(--text-muted)] mt-1 block">
                {data.studentCount} active students
              </span>
            </div>

            <div className="brutal-card p-4">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                Hygiene Alerts
              </span>
              <span className="chunky-heading text-3xl sm:text-4xl text-red-600 dark:text-red-400 mt-1 block">
                {data.hygieneAlerts.length}
              </span>
              <span className="text-[10px] font-mono text-[var(--text-muted)] mt-1 block">
                Flagged for committee review
              </span>
            </div>
          </div>

          {/* GEMINI AI WEEKLY SUMMARY CARD */}
          <div className="brutal-card p-6 border-4 border-accent bg-accent/5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-3 border-b-2 border-[var(--border-ink)]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="sticker-badge bg-accent text-white px-2 py-0.5 text-xs -rotate-1">
                    Gemini AI Analytics
                  </span>
                  <span className="text-xs font-mono font-bold text-accent">
                    Privacy-Guarded Natural Language Synthesis
                  </span>
                </div>
                <h3 className="chunky-heading text-2xl text-[var(--text-main)] mt-1">
                  WEEKLY AI COMMENT THEMES
                </h3>
              </div>

              <button
                onClick={handleGenerateAiSummary}
                disabled={generatingAi}
                className="px-4 py-2 bg-accent text-white font-mono text-xs font-bold uppercase tracking-wider brutal-btn flex items-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${generatingAi ? "animate-spin" : ""}`} />
                <span>{generatingAi ? "Analyzing with Gemini..." : "Generate Fresh Summary"}</span>
              </button>
            </div>

            {aiMessage && (
              <div className="p-2 mb-4 text-xs font-mono bg-[var(--surface-card)] border border-[var(--border-ink)]">
                {aiMessage}
              </div>
            )}

            {data.latestAiSummary ? (
              <div className="space-y-4">
                <p className="text-sm text-[var(--text-main)] leading-relaxed">
                  {data.latestAiSummary.summaryText}
                </p>

                {/* Grouped Theme Badges with Counts */}
                {Array.isArray(data.latestAiSummary.themes) && data.latestAiSummary.themes.length > 0 && (
                  <div>
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-2">
                      Grouped Thematic Clusters & Kitchen Recommendations:
                    </span>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {data.latestAiSummary.themes.map((th: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-3 bg-[var(--surface-card)] border-2 border-[var(--border-ink)] flex flex-col justify-between"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-xs text-[var(--text-main)]">
                              {th.theme}
                            </span>
                            <span
                              className={`text-[10px] font-mono font-bold px-1.5 py-0.5 ${
                                th.sentiment === "POSITIVE"
                                  ? "bg-emerald-100 text-emerald-800 border border-emerald-600"
                                  : "bg-amber-100 text-amber-900 border border-amber-600"
                              }`}
                            >
                              {th.count} mentions
                            </span>
                          </div>
                          {th.suggestedAction && (
                            <p className="text-[11px] text-[var(--text-muted)] mt-1">
                              👉 <strong>Action:</strong> {th.suggestedAction}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-6 text-xs text-[var(--text-muted)] font-mono">
                No AI summary generated yet for this week. Click "Generate Fresh Summary" to process student comments.
              </div>
            )}
          </div>

          {/* MEAL-TYPE RATING TRENDS & SMALL GROUP SUPPRESSION */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="brutal-card p-5">
              <h4 className="chunky-heading text-lg text-[var(--text-main)] mb-3">
                RATING TREND PER MEAL
              </h4>
              <div className="space-y-3">
                {data.mealSummary.map((m) => (
                  <div
                    key={m.meal}
                    className="p-3 border-2 border-[var(--border-ink)] bg-[var(--surface-card)] flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-sm text-[var(--text-main)] block">
                        {m.meal}
                      </span>
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">
                        {m.count} ratings · {m.hygieneCount} hygiene reports
                      </span>
                    </div>

                    <div>
                      {m.isSuppressed ? (
                        <span className="text-[10px] font-mono px-2 py-1 bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-500 font-bold">
                          Protected (&lt; 5 ratings)
                        </span>
                      ) : (
                        <span className="chunky-heading text-xl text-accent">
                          {m.avgRating ? `${m.avgRating}★` : "—"}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* TAG FREQUENCY PIE/BAR */}
            <div className="brutal-card p-5">
              <h4 className="chunky-heading text-lg text-[var(--text-main)] mb-3">
                MOST FREQUENT TAGS
              </h4>
              <div className="space-y-2">
                {Object.entries(data.tagCounts).map(([tag, count]) => (
                  <div key={tag} className="flex items-center justify-between p-2 border border-[var(--border-ink)] bg-[var(--surface-card)] text-xs">
                    <span className="font-mono font-bold text-[var(--text-main)]">
                      #{tag}
                    </span>
                    <span className="font-mono text-accent font-bold">
                      {count} tags
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* BEST AND WORST DISHES */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Best Dishes */}
            <div className="brutal-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <ThumbsUp className="w-4 h-4 text-emerald-600" />
                <h4 className="chunky-heading text-lg text-[var(--text-main)]">
                  BEST-RATED DISHES
                </h4>
              </div>
              {data.bestDishes.length > 0 ? (
                <div className="space-y-2">
                  {data.bestDishes.map((dish) => (
                    <div
                      key={dish.name}
                      className="p-2.5 border-2 border-[var(--border-ink)] bg-[var(--surface-card)] flex items-center justify-between text-xs"
                    >
                      <span className="font-bold text-[var(--text-main)]">
                        {dish.name}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">
                          {dish.approvalRate}% Approval
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)]">
                          ({dish.totalVotes} votes)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)] font-mono">
                  Requires at least 5 votes per dish to compute approval ranking.
                </p>
              )}
            </div>

            {/* Worst Dishes */}
            <div className="brutal-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <ThumbsDown className="w-4 h-4 text-red-600" />
                <h4 className="chunky-heading text-lg text-[var(--text-main)]">
                  WORST-RATED DISHES
                </h4>
              </div>
              {data.worstDishes.length > 0 ? (
                <div className="space-y-2">
                  {data.worstDishes.map((dish) => (
                    <div
                      key={dish.name}
                      className="p-2.5 border-2 border-[var(--border-ink)] bg-[var(--surface-card)] flex items-center justify-between text-xs"
                    >
                      <span className="font-bold text-[var(--text-main)]">
                        {dish.name}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-red-600 dark:text-red-400 font-mono font-bold">
                          {dish.approvalRate}% Approval
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)]">
                          ({dish.downVotes} downvotes)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)] font-mono">
                  Requires at least 5 votes per dish to compute ranking.
                </p>
              )}
            </div>
          </div>

          {/* HYGIENE ALERTS FEED */}
          {data.hygieneAlerts.length > 0 && (
            <div className="brutal-card p-6 border-4 border-red-600 bg-red-50/20">
              <div className="flex items-center gap-2 mb-3">
                <ShieldAlert className="w-5 h-5 text-red-600" />
                <h4 className="chunky-heading text-xl text-red-700 dark:text-red-400">
                  FLAGGED HYGIENE ISSUES
                </h4>
              </div>
              <div className="space-y-2">
                {data.hygieneAlerts.map((alert, i) => (
                  <div
                    key={i}
                    className="p-3 bg-[var(--surface-card)] border-2 border-red-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <span className="sticker-badge bg-red-600 text-white px-2 py-0.5 text-[10px] mr-2">
                        {alert.mealType}
                      </span>
                      <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
                        {alert.date}
                      </span>
                      <p className="text-xs text-[var(--text-main)] font-medium mt-1">
                        "{alert.comment}"
                      </p>
                    </div>
                    <span className="text-[10px] font-mono text-red-600 font-bold uppercase whitespace-nowrap">
                      Pending Action
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: POST "YOU SAID, WE DID" ACTIONS */}
      {activeTab === "ACTIONS" && (
        <div className="brutal-card p-6 max-w-xl">
          <h3 className="chunky-heading text-2xl text-[var(--text-main)] mb-2">
            POST KITCHEN ACTION TAKEN
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-6">
            Keep students informed. Published actions appear immediately on the hostel home screen under "You said, we did".
          </p>

          <form onSubmit={handlePostAction} className="space-y-4">
            <div>
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                Student Complaint / Feedback
              </label>
              <textarea
                required
                value={feedbackInput}
                onChange={(e) => setFeedbackInput(e.target.value)}
                placeholder="e.g. Sambar was watery and cold on Wednesday afternoon"
                rows={2}
                className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)]"
              />
            </div>

            <div>
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                Corrective Action Taken
              </label>
              <textarea
                required
                value={actionInput}
                onChange={(e) => setActionInput(e.target.value)}
                placeholder="e.g. Bain-marie heating replaced; cook instructed to use 1:3 dal proportion."
                rows={2}
                className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)]"
              />
            </div>

            <div>
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                Category
              </label>
              <select
                value={actionCategory}
                onChange={(e) => setActionCategory(e.target.value)}
                className="w-full p-2 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)]"
              >
                <option value="Taste & Recipe">Taste & Recipe</option>
                <option value="Hygiene & Sanitation">Hygiene & Sanitation</option>
                <option value="Temperature & Freshness">Temperature & Freshness</option>
                <option value="Quantity & Portions">Quantity & Portions</option>
                <option value="Timing & Queue">Timing & Queue</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={actionSubmitting}
              className="w-full py-3 bg-accent text-white font-mono text-xs font-bold uppercase tracking-wider brutal-btn"
            >
              {actionSubmitting ? "Posting..." : "Publish Action to Students"}
            </button>
          </form>
        </div>
      )}

      {/* TAB: MENU EDITOR */}
      {activeTab === "MENU" && (
        <div className="space-y-6 max-w-2xl">
          <div className="flex items-center justify-between pb-3 border-b-2 border-[var(--border-ink)]">
            <div>
              <h3 className="chunky-heading text-2xl text-[var(--text-main)]">
                WEEKLY MENU EDITOR
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Update dishes served for each meal or copy last week's entire schedule.
              </p>
            </div>

            <button
              onClick={handleCopyMenu}
              disabled={copyingMenu}
              className="px-3 py-1.5 text-xs font-mono font-bold uppercase tracking-wider border-2 border-[var(--border-ink)] bg-[var(--surface-card)] hover:bg-accent hover:text-white flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copyingMenu ? "Copying..." : "Copy Last Week"}</span>
            </button>
          </div>

          <form onSubmit={handleSaveMenu} className="brutal-card p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                  Day of Week
                </label>
                <select
                  value={editDay}
                  onChange={(e) => setEditDay(e.target.value)}
                  className="w-full p-2 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)] font-bold"
                >
                  {["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"].map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                  Meal Type
                </label>
                <select
                  value={editMeal}
                  onChange={(e) => setEditMeal(e.target.value)}
                  className="w-full p-2 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)] font-bold"
                >
                  {["BREAKFAST", "LUNCH", "SNACKS", "DINNER"].map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                Dishes (Comma-separated)
              </label>
              <input
                type="text"
                required
                value={editDishes}
                onChange={(e) => setEditDishes(e.target.value)}
                placeholder="e.g. Masala Dosa, Sambar, Coconut Chutney, Tea"
                className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)]"
              />
              <span className="text-[10px] font-mono text-[var(--text-muted)] mt-1 block">
                Students will be able to give individual thumbs-up/down for each dish.
              </span>
            </div>

            <button
              type="submit"
              disabled={menuSaving}
              className="w-full py-3 bg-accent text-white font-mono text-xs font-bold uppercase tracking-wider brutal-btn"
            >
              {menuSaving ? "Saving..." : "Save Menu Dishes"}
            </button>
          </form>
        </div>
      )}

      {/* TAB: CREATE POLL */}
      {activeTab === "POLLS" && (
        <div className="brutal-card p-6 max-w-xl">
          <h3 className="chunky-heading text-2xl text-[var(--text-main)] mb-2">
            PROPOSE WEEKLY MENU POLL
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-6">
            Propose specials (e.g. Sunday Biryani vs Chole Bhature). Students cast 1 anonymous vote.
          </p>

          <form onSubmit={handleCreatePoll} className="space-y-4">
            <div>
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                Poll Question / Title
              </label>
              <input
                type="text"
                required
                value={pollTitle}
                onChange={(e) => setPollTitle(e.target.value)}
                placeholder="e.g. Sunday Special: Hyderabadi Dum Biryani vs Chole Bhature"
                className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)]"
              />
            </div>

            <div>
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                Options
              </label>
              <div className="space-y-2">
                {pollOptions.map((opt, i) => (
                  <input
                    key={i}
                    type="text"
                    required
                    value={opt}
                    onChange={(e) => {
                      const updated = [...pollOptions];
                      updated[i] = e.target.value;
                      setPollOptions(updated);
                    }}
                    placeholder={`Option ${i + 1}`}
                    className="w-full p-2 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)]"
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPollOptions([...pollOptions, ""])}
                className="mt-2 text-xs font-mono text-accent font-bold hover:underline"
              >
                + Add Another Option
              </button>
            </div>

            <button
              type="submit"
              disabled={pollSubmitting}
              className="w-full py-3 bg-accent text-white font-mono text-xs font-bold uppercase tracking-wider brutal-btn"
            >
              {pollSubmitting ? "Publishing Poll..." : "Launch Live Poll"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

