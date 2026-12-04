"use client";

import React from "react";
import CertificateManagementPanel from "@/components/admin/CertificateManagementPanel";
import { Award } from "lucide-react";

export default function AdminCertificatesPage() {
  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-bold text-accent uppercase tracking-wider mb-1">
          <Award className="w-4 h-4" /> Certificate Management
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Admin Certificate Management
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Review volunteer certificate applications, upload PDF or image certificates to Firebase Storage, and issue official credentials.
        </p>
      </div>

      <CertificateManagementPanel />
    </div>
  );
}
