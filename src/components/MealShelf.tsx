"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { Utensils, Clock, ChevronRight, CheckCircle2, AlertTriangle, Flame } from "lucide-react";
import { MealTypeString } from "@/lib/time";

export interface MealTrayInfo {
  mealType: MealTypeString;
  timing: string; // "07:30 - 09:30"
  ratingWindow: string; // "07:30 - 10:30"
  isOpen: boolean;
  dishes: string[];
  userRated?: boolean;
  userRating?: number;
}

interface MealShelfProps {
  hostelSlug: string;
  trays: MealTrayInfo[];
}

export function MealShelf({ hostelSlug, trays }: MealShelfProps) {
  const shelfRef = useRef<HTMLDivElement>(null);

  const mealIcons: Record<MealTypeString, string> = {
    BREAKFAST: "🥞",
    LUNCH: "🍛",
    SNACKS: "☕",
    DINNER: "🥘",
  };

  return (
    <div className="relative">
      <div
        ref={shelfRef}
        className="flex gap-4 overflow-x-auto pb-4 pt-1 snap-x scrollbar-thin select-none"
      >
        {trays.map((tray) => {
          return (
            <div
              key={tray.mealType}
              className={`flex-none w-[270px] sm:w-[290px] snap-start brutal-card p-4 flex flex-col justify-between transition-transform hover:-translate-y-1 ${
                tray.isOpen ? "border-accent ring-2 ring-accent/30" : ""
              }`}
            >
              <div>
                {/* Header Badge */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{mealIcons[tray.mealType]}</span>
                    <div>
                      <h4 className="chunky-heading text-base text-[var(--text-main)]">
                        {tray.mealType}
                      </h4>
                      <span className="text-[10px] font-mono font-bold text-[var(--text-muted)] flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {tray.timing}
                      </span>
                    </div>
                  </div>
                  {tray.isOpen ? (
                    <span className="sticker-badge bg-accent text-white px-2 py-0.5 text-[10px] animate-pulse">
                      Rating Live
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono px-2 py-0.5 border border-[var(--border-ink)] bg-[var(--surface-subtle)] text-[var(--text-muted)]">
                      Closed
                    </span>
                  )}
                </div>

                {/* Dish List */}
                <div className="my-3 py-2 border-y-2 border-dashed border-[var(--border-ink)]">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] block mb-1.5 font-bold">
                    Today's Menu Items:
                  </span>
                  <ul className="space-y-1 text-xs font-bold text-[var(--text-main)]">
                    {tray.dishes.length > 0 ? (
                      tray.dishes.map((dish, i) => (
                        <li key={i} className="flex items-center gap-1.5 truncate">
                          <span className="text-accent text-[8px]">●</span>
                          <span className="truncate">{dish}</span>
                        </li>
                      ))
                    ) : (
                      <li className="text-[var(--text-muted)] italic font-normal text-[11px]">
                        Menu not updated by committee yet
                      </li>
                    )}
                  </ul>
                </div>
              </div>

              {/* Action Button */}
              <div className="mt-3 pt-2">
                {tray.userRated ? (
                  <div className="p-2 border-2 border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-between text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Rated {tray.userRating}★</span>
                    </span>
                    <Link
                      href={`/h/${hostelSlug}/rate?meal=${tray.mealType}`}
                      className="text-[10px] underline hover:text-emerald-950"
                    >
                      Edit
                    </Link>
                  </div>
                ) : tray.isOpen ? (
                  <Link
                    href={`/h/${hostelSlug}/rate?meal=${tray.mealType}`}
                    className="w-full py-2.5 px-3 bg-accent text-white font-mono text-xs uppercase tracking-wider font-bold brutal-btn flex items-center justify-center gap-1.5"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>Rate In 10s</span>
                    <ChevronRight className="w-3.5 h-3.5 ml-auto" />
                  </Link>
                ) : (
                  <div className="text-center py-2 text-[11px] font-mono text-[var(--text-muted)] bg-[var(--surface-subtle)] border border-[var(--border-ink)]">
                    Rating opens {tray.ratingWindow.split("-")[0].trim()} IST
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

