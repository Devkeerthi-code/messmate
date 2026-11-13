"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShieldCheck, ShieldAlert, AlertTriangle, ExternalLink } from "lucide-react";

interface AdminHostelsClientProps {
  initialHostels: Array<{
    id: string;
    name: string;
    slug: string;
    inviteCode: string;
    status: "ACTIVE" | "SUSPENDED";
    createdAt: string;
    _count: {
      users: number;
      ratings: number;
      polls: number;
    };
  }>;
}

export function AdminHostelsClient({ initialHostels }: AdminHostelsClientProps) {
  const [hostels, setHostels] = useState(initialHostels);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const toggleStatus = async (hostelId: string, currentStatus: "ACTIVE" | "SUSPENDED") => {
    const nextStatus = currentStatus === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    setLoadingId(hostelId);

    try {
      const res = await fetch("/api/admin/hostels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hostelId, status: nextStatus }),
      });

      if (res.ok) {
        setHostels((prev) =>
          prev.map((h) => (h.id === hostelId ? { ...h, status: nextStatus } : h))
        );
      }
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="brutal-card p-6 overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b-2 border-[var(--border-ink)] font-mono text-xs uppercase text-[var(--text-muted)]">
            <th className="py-2.5 px-3">Hostel</th>
            <th className="py-2.5 px-3">URL Slug</th>
            <th className="py-2.5 px-3">Invite Code</th>
            <th className="py-2.5 px-3">Residents</th>
            <th className="py-2.5 px-3">Ratings</th>
            <th className="py-2.5 px-3">Status</th>
            <th className="py-2.5 px-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="text-xs divide-y divide-[var(--border-ink)]">
          {hostels.map((h) => (
            <tr key={h.id} className="hover:bg-[var(--surface-subtle)]">
              <td className="py-3 px-3 font-bold text-[var(--text-main)]">
                {h.name}
              </td>
              <td className="py-3 px-3 font-mono text-accent">
                <Link href={`/h/${h.slug}`} className="hover:underline flex items-center gap-1">
                  <span>/h/{h.slug}</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </td>
              <td className="py-3 px-3 font-mono font-bold">
                {h.inviteCode}
              </td>
              <td className="py-3 px-3 font-mono">
                {h._count.users}
              </td>
              <td className="py-3 px-3 font-mono">
                {h._count.ratings}
              </td>
              <td className="py-3 px-3">
                <span
                  className={`px-2 py-0.5 font-mono text-[10px] font-bold border uppercase ${
                    h.status === "ACTIVE"
                      ? "bg-emerald-100 text-emerald-800 border-emerald-600"
                      : "bg-red-100 text-red-800 border-red-600"
                  }`}
                >
                  {h.status}
                </span>
              </td>
              <td className="py-3 px-3 text-right">
                <button
                  onClick={() => toggleStatus(h.id, h.status)}
                  disabled={loadingId === h.id}
                  className={`px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider border-2 border-[var(--border-ink)] shadow-brutalSm transition-all ${
                    h.status === "ACTIVE"
                      ? "bg-red-600 text-white hover:bg-red-700"
                      : "bg-emerald-600 text-white hover:bg-emerald-700"
                  }`}
                >
                  {loadingId === h.id
                    ? "Updating..."
                    : h.status === "ACTIVE"
                    ? "Suspend Hostel"
                    : "Activate Hostel"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

