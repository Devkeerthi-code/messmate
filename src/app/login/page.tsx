"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { UtensilsCrossed, AlertTriangle, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const [mode, setMode] = useState<"LOGIN" | "REGISTER">("LOGIN");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const endpoint = mode === "LOGIN" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "LOGIN"
          ? { email, password }
          : { name, email, password, inviteCode, rollNumber };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed");
      }

      if (data.user?.hostelSlug) {
        router.push(`/h/${data.user.hostelSlug}`);
      } else {
        router.push(callbackUrl);
      }
      router.refresh();
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
      <Navbar />

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="brutal-card p-6 sm:p-8 w-full max-w-md">
          {/* Mode Switcher Tabs */}
          <div className="grid grid-cols-2 gap-2 mb-6 border-b-2 border-[var(--border-ink)] pb-4">
            <button
              type="button"
              onClick={() => {
                setMode("LOGIN");
                setError(null);
              }}
              className={`py-2 text-xs font-mono font-bold uppercase tracking-wider border-2 border-[var(--border-ink)] transition-all ${
                mode === "LOGIN"
                  ? "bg-accent text-white shadow-brutal"
                  : "bg-[var(--surface-subtle)] text-[var(--text-muted)]"
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("REGISTER");
                setError(null);
              }}
              className={`py-2 text-xs font-mono font-bold uppercase tracking-wider border-2 border-[var(--border-ink)] transition-all ${
                mode === "REGISTER"
                  ? "bg-accent text-white shadow-brutal"
                  : "bg-[var(--surface-subtle)] text-[var(--text-muted)]"
              }`}
            >
              Student Register
            </button>
          </div>

          <div className="mb-6">
            <h2 className="chunky-heading text-2xl sm:text-3xl text-[var(--text-main)]">
              {mode === "LOGIN" ? "ACCESS YOUR MESS" : "JOIN AS STUDENT"}
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-1 font-mono">
              {mode === "LOGIN"
                ? "Sign in with your email to rate meals and vote."
                : "Register with your student roll number and hostel invite code."}
            </p>
          </div>

          {error && (
            <div className="bg-red-50 dark:bg-red-950/50 border-2 border-red-600 p-3 mb-4 text-xs font-bold text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "REGISTER" && (
              <div>
                <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)]"
                />
              </div>
            )}

            <div>
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@college.edu"
                className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)]"
              />
            </div>

            <div>
              <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)]"
              />
            </div>

            {mode === "REGISTER" && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                      Roll Number
                    </label>
                    <input
                      type="text"
                      required
                      value={rollNumber}
                      onChange={(e) => setRollNumber(e.target.value)}
                      placeholder="21BCE1042"
                      className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                      Hostel Invite Code
                    </label>
                    <input
                      type="text"
                      required
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value)}
                      placeholder="CAUV-2026"
                      className="w-full p-2.5 text-xs border-2 border-[var(--border-ink)] bg-[var(--surface-card)] uppercase"
                    />
                  </div>
                </div>
                <span className="text-[10px] text-[var(--text-muted)] block">
                  Roll numbers are unique per hostel to enforce one account per student.
                </span>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-accent text-white font-mono text-xs font-bold uppercase tracking-wider brutal-btn flex items-center justify-center gap-2 mt-2"
            >
              <span>{loading ? "Verifying..." : mode === "LOGIN" ? "Sign In" : "Create Account & Join"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-4 border-t-2 border-[var(--border-ink)] text-center text-xs font-mono">
            <span className="text-[var(--text-muted)]">Looking to set up a new mess? </span>
            <Link href="/hostels/new" className="text-accent font-bold hover:underline">
              Create Hostel
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

