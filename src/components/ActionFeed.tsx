import React from "react";
import { CheckCircle, AlertCircle, ArrowRight, MessageSquareQuote } from "lucide-react";

export interface ActionFeedItem {
  id: string;
  studentFeedback: string;
  actionTaken: string;
  status: "IN_PROGRESS" | "RESOLVED";
  category: string;
  createdAt: string;
}

interface ActionFeedProps {
  actions: ActionFeedItem[];
}

export function ActionFeed({ actions }: ActionFeedProps) {
  if (actions.length === 0) {
    return (
      <div className="brutal-card p-6 text-center text-[var(--text-muted)]">
        <MessageSquareQuote className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p className="font-bold text-sm">No kitchen actions posted yet.</p>
        <p className="text-xs mt-1">
          When the mess committee takes action on student ratings, they will be posted here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {actions.map((act) => (
        <div
          key={act.id}
          className="brutal-card p-4 sm:p-5 transition-transform hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 border border-[var(--border-ink)] bg-[var(--surface-subtle)]">
              {act.category}
            </span>
            <div className="flex items-center gap-1.5 text-xs font-bold">
              {act.status === "RESOLVED" ? (
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>Resolved</span>
                </span>
              ) : (
                <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>In Progress</span>
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div className="p-3 bg-[var(--surface-subtle)] border-l-4 border-amber-500">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 block mb-0.5">
                Students Said:
              </span>
              <p className="text-sm font-medium text-[var(--text-main)] italic">
                "{act.studentFeedback}"
              </p>
            </div>

            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border-l-4 border-emerald-600">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block mb-0.5">
                Kitchen Committee Did:
              </span>
              <p className="text-sm font-bold text-[var(--text-main)]">
                {act.actionTaken}
              </p>
            </div>
          </div>

          <div className="mt-3 text-right">
            <span className="text-[10px] font-mono text-[var(--text-muted)]">
              Updated {new Date(act.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

