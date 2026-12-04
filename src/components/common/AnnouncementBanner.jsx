"use client";

import React, { useState } from "react";
import { useRealtimeAnnouncements } from "@/hooks/useRealtime";
import { Megaphone, X, AlertTriangle, CheckCircle2, Info } from "lucide-react";

export default function AnnouncementBanner({ role = "all" }) {
  const { announcements } = useRealtimeAnnouncements();
  const [dismissedIds, setDismissedIds] = useState([]);

  const active = announcements.filter(
    (a) =>
      a.isActive !== false &&
      !dismissedIds.includes(a.id) &&
      (a.targetRole === "all" || !a.targetRole || a.targetRole === role)
  );

  if (active.length === 0) return null;

  const latest = active[0];
  const styleMap = {
    warning: "bg-amber-50 border-amber-200 text-amber-900",
    success: "bg-emerald-50 border-emerald-200 text-emerald-900",
    info: "bg-indigo-50 border-indigo-200 text-indigo-900",
  };
  const Icon =
    latest.type === "warning"
      ? AlertTriangle
      : latest.type === "success"
      ? CheckCircle2
      : Megaphone || Info;

  return (
    <div
      className={`mb-5 rounded-2xl border px-4 py-3 flex items-start justify-between gap-3 text-xs ${
        styleMap[latest.type] || styleMap.info
      }`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">{latest.title}</span>
          {latest.message && <span className="ml-2 opacity-90">{latest.message}</span>}
        </div>
      </div>
      <button
        onClick={() => setDismissedIds([...dismissedIds, latest.id])}
        className="opacity-60 hover:opacity-100 shrink-0"
        aria-label="Dismiss announcement"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
