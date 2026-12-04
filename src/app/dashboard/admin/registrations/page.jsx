"use client";

import React from "react";
import RegistrationManagementPanel from "@/components/admin/RegistrationManagementPanel";
import { ClipboardList } from "lucide-react";

export default function AdminRegistrationsPage() {
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider mb-1">
          <ClipboardList className="w-4 h-4" /> Registration Management
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Manage Event Registrations
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          View all volunteers registered for events, search by name or email, filter by event/status, and approve or reject participation.
        </p>
      </div>

      <RegistrationManagementPanel />
    </div>
  );
}
