"use client";

import React from "react";
import { useAuth } from "@/context/AuthContext";
import {
  useRealtimeCertificates,
  useRealtimeCertificateApplications,
} from "@/hooks/useRealtime";
import CertificateCard from "@/components/common/CertificateCard";
import Link from "next/link";
import { Award, ShieldCheck, Compass, Loader2, Clock, XCircle } from "lucide-react";

export default function VolunteerCertificatesPage() {
  const { user } = useAuth();
  const { certificates, loading: certsLoading } = useRealtimeCertificates(user?.uid);
  const { certificateApplications, loading: appsLoading } = useRealtimeCertificateApplications({
    volunteerId: user?.uid,
  });

  if (!user) return null;

  const nonIssuedApplications = certificateApplications.filter((a) => a.status !== "Issued");

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-bold text-accent uppercase tracking-wider mb-1">
            <Award className="w-4 h-4" /> My Certificates
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Earned Digital Certificates
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            View and download your approved and issued certificates as PDFs, and track pending or rejected certificate applications.
          </p>
        </div>

        <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-2xl flex items-center gap-3 shrink-0">
          <ShieldCheck className="w-8 h-8 text-primary" />
          <div className="text-xs">
            <strong className="text-slate-900 block font-bold">
              {certificates.length} Issued Credentials
            </strong>
            <span className="text-indigo-700 font-medium">Private &amp; Verified Access</span>
          </div>
        </div>
      </div>

      {/* Issued Certificates */}
      {certsLoading ? (
        <div className="bg-white rounded-3xl p-16 text-center border border-slate-200 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
          <span>Loading your certificates from Firestore...</span>
        </div>
      ) : certificates.length === 0 ? (
        <div className="bg-white rounded-3xl p-14 text-center border border-slate-200 shadow-subtle space-y-4 max-w-lg mx-auto">
          <Award className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No Certificates Issued Yet</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Register for events, wait for admin approval, and apply for your certificate from the Volunteer Dashboard.
          </p>
          <div className="flex justify-center gap-3">
            <Link
              href="/dashboard/volunteer"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primary-dark shadow-sm"
            >
              Back to Dashboard
            </Link>
            <Link
              href="/opportunities"
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50"
            >
              <Compass className="w-4 h-4" /> Browse Events
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {certificates.map((cert) => (
            <CertificateCard key={cert.id} certificate={cert} />
          ))}
        </div>
      )}

      {/* Pending / Rejected Certificate Applications */}
      {!appsLoading && nonIssuedApplications.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">
              Pending &amp; Rejected Certificate Applications
            </h3>
            <p className="text-xs text-slate-500">
              Applications currently awaiting admin review or rejected
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {nonIssuedApplications.map((app) => (
              <div
                key={app.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-start gap-3">
                  {app.status === "Rejected" ? (
                    <XCircle className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                  ) : (
                    <Clock className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                  )}
                  <div>
                    <div className="font-bold text-slate-900">{app.eventName}</div>
                    <div className="text-[11px] text-slate-500">
                      Applied on {new Date(app.applicationDate).toLocaleDateString()}
                      {app.adminRemarks ? ` · Remarks: ${app.adminRemarks}` : ""}
                    </div>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold w-fit ${
                    app.status === "Rejected"
                      ? "bg-rose-100 text-rose-800"
                      : app.status === "Approved"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {app.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
