"use client";

import React from "react";
import { Sparkles } from "lucide-react";

const TICKER_ITEMS = [
  "⭐ 4.8 Dal Makhani yesterday",
  "⚠️ 'Chai too sweet' — Kitchen reduced sugar ratio by 25%",
  "🗳️ Sunday Special: Biryani leading Chole Bhature with 68%",
  "🔥 842 verified ratings submitted today across campuses",
  "🛡️ 100% Anonymous: Zero student IDs linked to food ratings",
  "⏱️ Live IST Meal Timings: 10-second one-handed rating window",
  "🥘 Rotis: 94% students voted 'Piping Hot' this afternoon",
];

export function TickerStrip() {
  return (
    <div className="bg-[var(--border-ink)] text-[var(--bg-canvas)] py-2.5 overflow-hidden border-b-2 border-[var(--border-ink)] select-none">
      <div className="animate-marquee flex items-center gap-8 whitespace-nowrap text-xs font-mono font-bold uppercase tracking-wider">
        {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
          <div key={idx} className="flex items-center gap-3">
            <span className="text-accent">●</span>
            <span>{item}</span>
            <Sparkles className="w-3 h-3 text-accent inline" />
          </div>
        ))}
      </div>
    </div>
  );
}

