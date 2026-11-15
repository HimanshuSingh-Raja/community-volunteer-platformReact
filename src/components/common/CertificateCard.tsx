"use client";

import React, { useState } from "react";
import { Certificate } from "@/types";
import { Download, CheckCircle, ExternalLink, ShieldCheck, Share2 } from "lucide-react";
import { generateCertificatePDF } from "@/lib/pdfGenerator";
import Link from "next/link";

interface CertificateCardProps {
  certificate: Certificate;
}

export default function CertificateCard({ certificate }: CertificateCardProps) {
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleDownload = () => {
    setDownloading(true);
    try {
      generateCertificatePDF(certificate);
    } catch (e) {
      console.error("PDF download error:", e);
    } finally {
      setTimeout(() => setDownloading(false), 500);
    }
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}/verify-certificate/${certificate.id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-subtle hover:shadow-card transition-all">
      {/* Decorative Top Diploma Header */}
      <div className="bg-gradient-to-r from-emerald-950 via-primary to-emerald-900 p-6 text-white relative overflow-hidden">
        <div className="absolute -right-8 -bottom-8 w-32 h-32 rounded-full border-4 border-white/10 pointer-events-none" />
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-accent/20 rounded-lg text-accent text-xs font-bold flex items-center gap-1">
              <ShieldCheck className="w-4 h-4 text-accent" /> Verified Credential
            </span>
          </div>
          <span className="text-[11px] font-mono text-emerald-200 bg-emerald-900/60 px-2.5 py-1 rounded-md border border-emerald-700/50">
            {certificate.id}
          </span>
        </div>

        <div className="mt-4">
          <p className="text-xs uppercase tracking-widest text-emerald-300 font-semibold">
            {certificate.ngoName}
          </p>
          <h3 className="text-lg font-bold text-white mt-1 leading-snug">
            {certificate.activityName}
          </h3>
        </div>
      </div>

      {/* Diploma Details */}
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <p className="text-[11px] text-slate-400 font-medium uppercase">Awarded To</p>
            <p className="text-sm font-bold text-slate-900">{certificate.volunteerName}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-slate-400 font-medium uppercase">Total Service</p>
            <p className="text-sm font-bold text-primary">{certificate.totalVerifiedHours} Hours Verified</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
          <div>
            <span className="text-slate-400 block text-[11px]">Completion Date</span>
            <span className="font-semibold text-slate-800">
              {new Date(certificate.completionDate).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Verification Code</span>
            <span className="font-mono text-[11px] text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
              {certificate.verificationCode}
            </span>
          </div>
        </div>

        {certificate.skillsDemonstrated && certificate.skillsDemonstrated.length > 0 && (
          <div className="pt-2">
            <span className="text-[11px] text-slate-400 block mb-1.5 font-medium">
              Demonstrated Competencies
            </span>
            <div className="flex flex-wrap gap-1.5">
              {certificate.skillsDemonstrated.map((s, i) => (
                <span
                  key={i}
                  className="text-[11px] bg-emerald-50 text-emerald-800 border border-emerald-200/60 px-2 py-0.5 rounded-md font-medium"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="flex-1 flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white text-xs font-semibold py-2.5 px-4 rounded-xl shadow-sm transition-colors"
          >
            <Download className="w-4 h-4" />
            {downloading ? "Preparing PDF..." : "Download PDF Certificate"}
          </button>

          <Link
            href={`/verify-certificate/${certificate.id}`}
            className="p-2.5 text-slate-600 hover:text-primary hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors"
            title="Public Verification Page"
          >
            <ExternalLink className="w-4 h-4" />
          </Link>

          <button
            onClick={handleCopyLink}
            className="p-2.5 text-slate-600 hover:text-primary hover:bg-slate-100 rounded-xl border border-slate-200 transition-colors"
            title="Copy Public Link"
          >
            {copied ? <CheckCircle className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
