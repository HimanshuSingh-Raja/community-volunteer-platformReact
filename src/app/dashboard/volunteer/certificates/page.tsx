"use client";

import React from "react";
import { useAuth } from "@/context/AuthContext";
import { useRealtimeCertificates } from "@/hooks/useRealtime";
import CertificateCard from "@/components/common/CertificateCard";
import Link from "next/link";
import { Award, ShieldCheck, ArrowRight, Compass } from "lucide-react";

export default function VolunteerCertificatesPage() {
  const { user } = useAuth();
  const { certificates } = useRealtimeCertificates(user?.uid);

  if (!user) return null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-bold text-accent uppercase tracking-wider mb-1">
            <Award className="w-4 h-4" /> Official Credentials
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Earned Digital Certificates
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            Each credential represents verified service hours authenticated by our partner NGOs. Download
            formal PDFs or share the public verification links.
          </p>
        </div>

        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 shrink-0">
          <ShieldCheck className="w-8 h-8 text-primary" />
          <div className="text-xs">
            <strong className="text-slate-900 block font-bold">{certificates.length} Official Credentials</strong>
            <span className="text-emerald-700 font-medium">100% Verifiable Online</span>
          </div>
        </div>
      </div>

      {/* Certificate Gallery */}
      {certificates.length === 0 ? (
        <div className="bg-white rounded-3xl p-16 text-center border border-slate-200 shadow-subtle space-y-4 max-w-lg mx-auto">
          <Award className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No Certificates Earned Yet</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Apply to upcoming volunteer drives, attend the event, and have the host NGO verify your attendance to earn official certificates!
          </p>
          <Link
            href="/opportunities"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primary-dark shadow-sm"
          >
            <Compass className="w-4 h-4" /> Explore Opportunities
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {certificates.map((cert) => (
            <CertificateCard key={cert.id} certificate={cert} />
          ))}
        </div>
      )}
    </div>
  );
}
