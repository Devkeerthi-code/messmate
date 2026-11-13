"use client";

import React, { useState, useEffect } from "react";
import confetti from "canvas-confetti";
import { ThumbsUp, ThumbsDown, AlertTriangle, CheckCircle2, Clock, ShieldCheck, Sparkles } from "lucide-react";

interface RatingFlowProps {
  hostelSlug: string;
  mealType: "BREAKFAST" | "LUNCH" | "SNACKS" | "DINNER";
  date: string; // YYYY-MM-DD
  dishes: string[];
  existingRating?: {
    id: string;
    rating: number;
    dishFeedback: Record<string, "UP" | "DOWN">;
    tags: string[];
    comment?: string;
    createdAt: string;
    isEditable: boolean;
  } | null;
  onSuccess?: () => void;
}

const QUICK_TAGS = [
  { id: "TASTY", label: "🔥 Super Tasty", color: "bg-emerald-100 text-emerald-900 border-emerald-600 dark:bg-emerald-950 dark:text-emerald-200" },
  { id: "TOO_OILY", label: "🛢️ Too Oily", color: "bg-amber-100 text-amber-900 border-amber-600 dark:bg-amber-950 dark:text-amber-200" },
  { id: "COLD", label: "❄️ Served Cold", color: "bg-blue-100 text-blue-900 border-blue-600 dark:bg-blue-950 dark:text-blue-200" },
  { id: "LESS_QUANTITY", label: "🥣 Less Quantity", color: "bg-purple-100 text-purple-900 border-purple-600 dark:bg-purple-950 dark:text-purple-200" },
  { id: "HYGIENE_ISSUE", label: "⚠️ Hygiene Issue", color: "bg-red-100 text-red-900 border-red-600 dark:bg-red-950 dark:text-red-200" },
];

export function RatingFlow({
  hostelSlug,
  mealType,
  date,
  dishes,
  existingRating,
  onSuccess,
}: RatingFlowProps) {
  const [rating, setRating] = useState<number>(existingRating?.rating || 4);
  const [dishFeedback, setDishFeedback] = useState<Record<string, "UP" | "DOWN">>(
    existingRating?.dishFeedback || {}
  );
  const [tags, setTags] = useState<string[]>(existingRating?.tags || []);
  const [comment, setComment] = useState<string>(existingRating?.comment || "");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(!!existingRating);
  const [error, setError] = useState<string | null>(null);

  const toggleDish = (dish: string, vote: "UP" | "DOWN") => {
    setDishFeedback((prev) => ({
      ...prev,
      [dish]: prev[dish] === vote ? ("" as any) : vote,
    }));
  };

  const toggleTag = (tagId: string) => {
    setTags((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]
    );
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/hostels/${hostelSlug}/ratings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mealType,
          date,
          rating,
          dishFeedback,
          tags,
          comment,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit rating");
      }

      setSubmitted(true);
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.7 },
        colors: ["#EA580C", "#F59E0B", "#10B981", "#18181B"],
      });

      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setSubmitting(false);
    }
  };

  const emojiLabels = ["😡 Terrible", "😐 Below Par", "🙂 Decent", "😋 Great", "🔥 Extraordinary"];

  return (
    <div className="brutal-card p-4 sm:p-6 max-w-lg mx-auto transition-all">
      {/* Header telemetry */}
      <div className="flex items-center justify-between pb-3 border-b-2 border-[var(--border-ink)] mb-4">
        <div className="flex items-center gap-2">
          <span className="sticker-badge bg-accent text-white px-2 py-0.5 text-xs -rotate-1">
            {mealType}
          </span>
          <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
            {date}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="w-4 h-4" />
          <span>Cryptographically Anonymous</span>
        </div>
      </div>

      {submitted && !existingRating?.isEditable && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-600 p-4 mb-4 text-center animate-bounce-once">
          <div className="flex justify-center mb-1 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h4 className="chunky-heading text-lg text-emerald-900 dark:text-emerald-200">
            VERIFIED & COUNTED!
          </h4>
          <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-1">
            HMAC voter hash recorded. Your identity cannot be deduced by the committee.
          </p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 dark:bg-red-950/50 border-2 border-red-600 p-3 mb-4 text-xs font-bold text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 1: Overall Vibe */}
      <div className="mb-6">
        <div className="flex items-baseline justify-between mb-2">
          <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
            1. Overall Meal Vibe
          </label>
          <span className="handwritten text-accent text-base font-bold">
            {emojiLabels[rating - 1]}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {[1, 2, 3, 4, 5].map((val) => {
            const emojis = ["😡", "😐", "🙂", "😋", "🔥"];
            const isSelected = rating === val;
            return (
              <button
                key={val}
                type="button"
                onClick={() => setRating(val)}
                className={`py-3 flex flex-col items-center justify-center border-2 border-[var(--border-ink)] transition-transform ${
                  isSelected
                    ? "bg-accent text-white shadow-brutal translate-x-[-1px] translate-y-[-1px] scale-105"
                    : "bg-[var(--surface-subtle)] text-[var(--text-main)] hover:bg-[var(--surface-card)]"
                }`}
              >
                <span className="text-2xl">{emojis[val - 1]}</span>
                <span className="text-[10px] font-mono font-bold mt-1">{val}★</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 2: Dish-Level Thumbs */}
      {dishes && dishes.length > 0 && (
        <div className="mb-6">
          <label className="block text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
            2. Dish Thumbs (Tap to rate dishes)
          </label>
          <div className="space-y-2">
            {dishes.map((dish) => {
              const vote = dishFeedback[dish];
              return (
                <div
                  key={dish}
                  className="flex items-center justify-between p-2.5 border-2 border-[var(--border-ink)] bg-[var(--surface-card)] shadow-brutalSm"
                >
                  <span className="font-bold text-sm text-[var(--text-main)] truncate max-w-[200px]">
                    {dish}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleDish(dish, "UP")}
                      className={`p-1.5 border-2 border-[var(--border-ink)] transition-transform ${
                        vote === "UP"
                          ? "bg-emerald-500 text-white shadow-brutalSm"
                          : "bg-[var(--surface-subtle)] hover:bg-emerald-100 dark:hover:bg-emerald-950"
                      }`}
                      title="Hit! Liked this dish"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleDish(dish, "DOWN")}
                      className={`p-1.5 border-2 border-[var(--border-ink)] transition-transform ${
                        vote === "DOWN"
                          ? "bg-red-500 text-white shadow-brutalSm"
                          : "bg-[var(--surface-subtle)] hover:bg-red-100 dark:hover:bg-red-950"
                      }`}
                      title="Miss! Poorly prepared"
                    >
                      <ThumbsDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 3: Quick Tags */}
      <div className="mb-6">
        <label className="block text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
          3. Quick Tags (Select all that apply)
        </label>
        <div className="flex flex-wrap gap-2">
          {QUICK_TAGS.map((tag) => {
            const isSelected = tags.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggleTag(tag.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-full border-2 border-[var(--border-ink)] transition-all ${
                  isSelected
                    ? `${tag.color} shadow-brutalSm scale-105`
                    : "bg-[var(--surface-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
                }`}
              >
                {tag.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 4: Optional Comment */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
            4. Quick Comment (Optional)
          </label>
          <span className="text-[10px] text-[var(--text-muted)]">
            Zero student names saved
          </span>
        </div>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="e.g. Sambar was cold today, but the aloo fry was exceptionally crispy!"
          rows={2}
          maxLength={300}
          className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>

      {/* Action Button */}
      <button
        type="button"
        disabled={submitting}
        onClick={handleSubmit}
        className="w-full py-3.5 px-4 bg-accent text-white font-mono text-sm uppercase tracking-wider font-bold brutal-btn flex items-center justify-center gap-2 disabled:opacity-50"
      >
        <Sparkles className="w-4 h-4" />
        <span>
          {submitting
            ? "Verifying HMAC & Saving..."
            : existingRating
            ? "Update Rating (2h Edit Window)"
            : "Submit 10-Second Feedback"}
        </span>
      </button>

      {existingRating && (
        <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
          <Clock className="w-3.5 h-3.5 text-accent" />
          <span>You can edit this rating for 2 hours after submission.</span>
        </div>
      )}
    </div>
  );
}

