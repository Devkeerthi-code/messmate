"use client";

import Link from "next/link";
import { useTheme } from "./ThemeProvider";
import { Sun, Moon, UtensilsCrossed, LogOut, LayoutDashboard, PlusCircle } from "lucide-react";

interface NavbarProps {
  user?: {
    name: string;
    email: string;
    role?: string;
    hostelSlug?: string;
    hostelName?: string;
  } | null;
}

export function Navbar({ user }: NavbarProps) {
  const { theme, toggleTheme } = useTheme();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  };

  return (
    <header className="sticky top-0 z-40 bg-[var(--bg-canvas)] border-b-2 border-[var(--border-ink)] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 bg-accent border-2 border-[var(--border-ink)] flex items-center justify-center text-white shadow-brutalSm group-hover:-rotate-3 transition-transform">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="chunky-heading text-xl sm:text-2xl tracking-tighter text-[var(--text-main)]">
              MESSMATE
            </span>
            {user?.hostelName && (
              <span className="text-[10px] uppercase font-bold text-accent tracking-wider -mt-1">
                {user.hostelName}
              </span>
            )}
          </div>
        </Link>

        {/* Center / Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-bold">
          <Link
            href="/#how-it-works"
            className="hover:text-accent transition-colors py-1"
          >
            How It Works
          </Link>
          <Link
            href="/#live-demo"
            className="hover:text-accent transition-colors py-1"
          >
            Live Demo
          </Link>
          {user?.hostelSlug && (
            <>
              <Link
                href={`/h/${user.hostelSlug}`}
                className="hover:text-accent transition-colors py-1 text-accent flex items-center gap-1"
              >
                <span>Today's Menu</span>
              </Link>
              {(user.role === "ADMIN" || user.role === "COMMITTEE") && (
                <Link
                  href={`/h/${user.hostelSlug}/committee`}
                  className="hover:text-accent transition-colors py-1 flex items-center gap-1.5"
                >
                  <LayoutDashboard className="w-4 h-4 text-accent" />
                  <span>Committee Dashboard</span>
                </Link>
              )}
            </>
          )}
        </nav>

        {/* Right Action Cluster */}
        <div className="flex items-center gap-3">
          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            aria-label="Toggle Dark/Light Mode"
            className="w-10 h-10 border-2 border-[var(--border-ink)] bg-[var(--surface-card)] flex items-center justify-center text-[var(--text-main)] shadow-brutalSm hover:translate-x-0.5 hover:translate-y-0.5 active:translate-x-1 active:translate-y-1 transition-transform"
          >
            {theme === "light" ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4 text-accent" />
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-block text-xs font-bold px-2.5 py-1 border-2 border-[var(--border-ink)] bg-[var(--surface-subtle)]">
                {user.name.split(" ")[0]} ({user.role || "STUDENT"})
              </span>
              <button
                onClick={handleLogout}
                title="Log Out"
                className="p-2 border-2 border-[var(--border-ink)] bg-[var(--surface-card)] hover:bg-red-500 hover:text-white transition-colors shadow-brutalSm"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="hidden sm:inline-block px-3 py-1.5 text-xs font-bold border-2 border-[var(--border-ink)] bg-[var(--surface-card)] shadow-brutalSm hover:bg-[var(--surface-subtle)] transition-colors"
              >
                Log In
              </Link>
              <Link
                href="/hostels/new"
                className="px-3.5 py-1.5 text-xs font-bold border-2 border-[var(--border-ink)] bg-accent text-white shadow-brutal hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 transition-all flex items-center gap-1.5"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Create Hostel</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

