"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { AlertTriangle, ArrowRight, CheckCircle2 } from "lucide-react";

export default function JoinHostelPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialHostelSlug = searchParams.get("hostel") || "";
  const initialCode = searchParams.get("code") || "";

  const [hostelSlug, setHostelSlug] = useState(initialHostelSlug);
  const [inviteCode, setInviteCode] = useState(initialCode);
  const [rollNumber, setRollNumber] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const targetSlug = hostelSlug.trim().toLowerCase() || "cauvery";
      const res = await fetch(`/api/hostels/${targetSlug}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inviteCode: inviteCode.trim().toUpperCase(),
          rollNumber: rollNumber.trim().toUpperCase(),
          roomNumber,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to join hostel");
      }

      router.push(`/h/${data.hostel.slug}`);
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Failed to join hostel");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
      <Navbar />

      <main className="max-w-md mx-auto px-4 py-12 flex-1 w-full flex items-center justify-center">
        <div className="brutal-card p-6 sm:p-8 w-full">
          <div className="mb-6">
            <span className="sticker-badge bg-accent text-white px-2 py-0.5 text-xs -rotate-1">
              STUDENT ONBOARDING
            </span>
            <h1 className="chunky-heading text-2xl sm:text-3xl text-[var(--text-main)] mt-1">
              JOIN YOUR HOSTEL
            </h1>
            <p className="text-xs text-[var(--text-muted)] mt-1 font-mono">
              Enter your student roll number and hostel invite code to start rating food.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 dark:bg-red-950/50 border-2 border-red-600 p-3 mb-4 text-xs font-bold text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                Hostel Slug
              </label>
              <input
                type="text"
                required
                value={hostelSlug}
                onChange={(e) => setHostelSlug(e.target.value.toLowerCase())}
                placeholder="cauvery or ganga"
                className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)] font-mono"
              />
            </div>

            <div>
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                Invite Code
              </label>
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="CAUV-2026"
                className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)] uppercase font-mono"
              />
            </div>

            <div>
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                Student Roll Number
              </label>
              <input
                type="text"
                required
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value.toUpperCase())}
                placeholder="21BCE1042"
                className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)] uppercase"
              />
              <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block">
                Roll number is unique per hostel (enforces 1 account per resident).
              </span>
            </div>

            <div>
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                Room Number (Optional)
              </label>
              <input
                type="text"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                placeholder="B-312"
                className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-accent text-white font-mono text-xs font-bold uppercase tracking-wider brutal-btn flex items-center justify-center gap-2"
            >
              <span>{loading ? "Joining..." : "Enter Hostel Portal"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

