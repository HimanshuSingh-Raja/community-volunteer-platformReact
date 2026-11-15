"use client";

import React from "react";
import { useAuth } from "@/context/AuthContext";
import { Shield, Building2, User } from "lucide-react";

/**
 * RoleBadge - Verified, Read-Only Role Indicator
 * Replaces the unverified public role switcher to prevent unauthorized privilege escalation.
 */
export function RoleBadge() {
  const { user, role } = useAuth();

  if (!user || !role) return null;

  const getRoleBadge = (r: string) => {
    switch (r) {
      case "admin":
        return {
          label: "Platform Admin",
          bg: "bg-purple-100 text-purple-800 border-purple-200",
          icon: Shield,
        };
      case "ngo":
        return {
          label: "NGO Partner",
          bg: "bg-emerald-100 text-emerald-800 border-emerald-200",
          icon: Building2,
        };
      default:
        return {
          label: "Volunteer",
          bg: "bg-orange-100 text-orange-800 border-orange-200",
          icon: User,
        };
    }
  };

  const badge = getRoleBadge(role);
  const Icon = badge.icon;

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.bg}`}
      title={`Authenticated as ${badge.label}`}
    >
      <Icon className="w-3.5 h-3.5" />
      <span>{badge.label}</span>
    </div>
  );
}

export default RoleBadge;
