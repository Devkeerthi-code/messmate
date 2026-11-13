import Link from "next/link";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { ShieldCheck, AlertTriangle, ArrowLeft } from "lucide-react";
import { AdminHostelsClient } from "./AdminHostelsClient";

export const dynamic = "force-dynamic";

export default async function PlatformAdminPage() {
  const session = await getSession();
  if (!session || !session.isPlatformAdmin) {
    redirect("/login?callbackUrl=/admin");
  }

  const hostels = await db.hostel.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: {
          users: true,
          ratings: true,
          polls: true,
        },
      },
    },
  });

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)]">
      <Navbar user={{ name: session.name, email: session.email, role: "PLATFORM_ADMIN" }} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex-1 w-full space-y-6">
        <div>
          <Link
            href="/"
            className="text-xs font-mono font-bold text-[var(--text-muted)] hover:text-accent flex items-center gap-1.5 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Home</span>
          </Link>
          <div className="flex items-center gap-2 mb-1">
            <span className="sticker-badge bg-red-600 text-white px-2 py-0.5 text-xs -rotate-1">
              PLATFORM SUPERADMIN
            </span>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              Authorized via ADMIN_EMAILS
            </span>
          </div>
          <h1 className="chunky-heading text-3xl sm:text-5xl text-[var(--text-main)]">
            HOSTEL GOVERNANCE
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 font-mono">
            Platform administrators have global suspension authority across all independent hostel messes.
          </p>
        </div>

        <AdminHostelsClient initialHostels={hostels as any} />
      </main>
    </div>
  );
}

