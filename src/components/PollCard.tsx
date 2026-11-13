"use client";

import React, { useState, useEffect } from "react";
import confetti from "canvas-confetti";
import { Vote, CheckCircle2, Clock, Sparkles } from "lucide-react";

interface PollOption {
  id: string;
  label: string;
  votesCount?: number;
}

interface PollCardProps {
  hostelSlug: string;
  poll: {
    id: string;
    title: string;
    description?: string | null;
    options: PollOption[];
    closesAt: string;
    isActive: boolean;
    userVotedOptionId?: string | null;
    totalVotes?: number;
  };
}

export function PollCard({ hostelSlug, poll: initialPoll }: PollCardProps) {
  const [poll, setPoll] = useState(initialPoll);
  const [votedOptionId, setVotedOptionId] = useState<string | null>(
    initialPoll.userVotedOptionId || null
  );
  const [submitting, setSubmitting] = useState(false);

  // Polling for live results every 5 seconds
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/hostels/${hostelSlug}/polls/${poll.id}`);
        if (res.ok) {
          const updated = await res.json();
          setPoll((prev) => ({
            ...prev,
            options: updated.options,
            totalVotes: updated.totalVotes,
            isActive: updated.isActive,
          }));
        }
      } catch {
        // Silent polling failure
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [hostelSlug, poll.id]);

  const handleVote = async (optionId: string) => {
    if (votedOptionId || submitting) return;
    setSubmitting(true);

    try {
      const res = await fetch(
        `/api/hostels/${hostelSlug}/polls/${poll.id}/vote`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ optionId }),
        }
      );

      const data = await res.json();
      if (res.ok) {
        setVotedOptionId(optionId);
        setPoll((prev) => ({
          ...prev,
          options: data.options,
          totalVotes: data.totalVotes,
        }));

        confetti({
          particleCount: 60,
          spread: 50,
          origin: { y: 0.8 },
          colors: ["#EA580C", "#10B981", "#3B82F6"],
        });
      }
    } catch (err) {
      console.error("Failed to vote in poll:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const totalVotes =
    poll.totalVotes ||
    poll.options.reduce((sum, opt) => sum + (opt.votesCount || 0), 0);

  return (
    <div className="brutal-card p-4 sm:p-6 transition-all">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="sticker-badge bg-emerald-500 text-white px-2 py-0.5 text-xs -rotate-2">
          Weekly Menu Poll
        </span>
        <div className="flex items-center gap-1 text-xs font-mono font-bold text-[var(--text-muted)]">
          <Clock className="w-3.5 h-3.5 text-accent" />
          <span>Closes {new Date(poll.closesAt).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</span>
        </div>
      </div>

      <h3 className="chunky-heading text-lg sm:text-xl text-[var(--text-main)] mt-1">
        {poll.title}
      </h3>
      {poll.description && (
        <p className="text-xs text-[var(--text-muted)] mt-1 mb-4">
          {poll.description}
        </p>
      )}

      {/* Options Stack */}
      <div className="space-y-3 mt-4">
        {poll.options.map((option) => {
          const count = option.votesCount || 0;
          const percentage = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
          const isSelected = votedOptionId === option.id;

          return (
            <div
              key={option.id}
              onClick={() => !votedOptionId && handleVote(option.id)}
              className={`relative overflow-hidden border-2 border-[var(--border-ink)] p-3.5 transition-all select-none ${
                votedOptionId
                  ? "cursor-default"
                  : "cursor-pointer hover:bg-[var(--surface-subtle)] active:translate-x-0.5 active:translate-y-0.5"
              } ${isSelected ? "ring-2 ring-accent" : ""}`}
            >
              {/* Animated Progress Fill Bar */}
              {totalVotes > 0 && (
                <div
                  className={`absolute top-0 bottom-0 left-0 transition-all duration-700 ease-out opacity-20 ${
                    isSelected ? "bg-accent opacity-30" : "bg-[var(--text-main)]"
                  }`}
                  style={{ width: `${percentage}%` }}
                />
              )}

              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  {isSelected && (
                    <CheckCircle2 className="w-4 h-4 text-accent flex-shrink-0" />
                  )}
                  <span className="font-bold text-sm text-[var(--text-main)]">
                    {option.label}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
                    {count} votes ({percentage}%)
                  </span>
                  {!votedOptionId && (
                    <button
                      type="button"
                      disabled={submitting}
                      className="px-2.5 py-1 text-xs font-bold bg-accent text-white border border-[var(--border-ink)] shadow-brutalSm hover:bg-orange-700"
                    >
                      Vote
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 pt-3 border-t-2 border-[var(--border-ink)] flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
        <span>{totalVotes} verified anonymous student votes</span>
        <span className="flex items-center gap-1 text-accent font-bold">
          <Sparkles className="w-3 h-3" />
          <span>Polling live</span>
        </span>
      </div>
    </div>
  );
}

