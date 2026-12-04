"use client";

import React, { useState } from "react";
import { store } from "@/lib/store";
import { firestoreCertificates, isFirestoreReady } from "@/lib/firestoreService";
import {
  ShieldCheck,
  Award,
  Search,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Download,
} from "lucide-react";
import { generateCertificatePDF } from "@/lib/pdfGenerator";
import Link from "next/link";

export default function VerifyCertificateIndexPage() {
  const [searchId, setSearchId] = useState("");
  const [cert, setCert] = useState(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    const query = searchId.trim();
    if (!query) return;

    setLoading(true);
    setSearched(true);

    // 1. Search local memory store
    const local = store.getCertificateById(query) || store.getCertificates().find((c) => c.verificationCode === query);
    if (local) {
      setCert(local);
      setLoading(false);
      return;
    }

    // 2. Search Cloud Firestore
    if (isFirestoreReady()) {
      try {
        const remote = await firestoreCertificates.get(query);
        if (remote) {
          setCert(remote);
          setLoading(false);
          return;
        }
      } catch (e) {
        console.warn("Firestore lookup error:", e);
      }
    }

    setCert(null);
    setLoading(false);
  };

  const sampleCertificates = store.getCertificates().slice(0, 3);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {/* Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4 text-indigo-600" />
          <span>Official Public Credential Registry</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Verify Volunteer Certificate
        </h1>
        <p className="text-xs text-slate-600 max-w-lg mx-auto leading-relaxed">
          Verify the authenticity of digital certificates issued by certified NGOs on ImpactBridge.
          Enter the unique Certificate ID or Verification Code to review verified service records.
        </p>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="max-w-xl mx-auto pt-4 flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="e.g. CERT-2026-GRE-4821 or V-8A9F2B"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white border border-slate-300 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary shadow-subtle"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5 shrink-0 disabled:opacity-50"
          >
            {loading ? "Searching..." : "Verify Credential"}
          </button>
        </form>
      </div>

      {/* Verification Result */}
      {searched && (
        <div className="pt-4">
          {cert ? (
            <div className="bg-white rounded-3xl border border-indigo-200 p-8 shadow-elevated space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-indigo-100 text-indigo-700 rounded-2xl flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div>
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wider ${
                        cert.status === "Revoked" ? "text-rose-700" : "text-indigo-700"
                      }`}
                    >
                      {cert.status === "Revoked"
                        ? "Revoked Certificate (Invalid)"
                        : "Verified Authentic Credential"}
                    </span>
                    <h2 className="text-xl font-bold text-slate-900">
                      {cert.activityName || cert.eventName}
                    </h2>
                    <p className="text-xs text-slate-500 font-mono">ID: {cert.id}</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => generateCertificatePDF(cert)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" /> Download PDF
                  </button>
                  <Link
                    href={`/verify-certificate/${cert.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold"
                  >
                    Direct Link <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 bg-slate-50 rounded-2xl">
                  <span className="text-[11px] text-slate-400 font-semibold block">Volunteer Name</span>
                  <span className="text-sm font-bold text-slate-800">{cert.volunteerName}</span>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl">
                  <span className="text-[11px] text-slate-400 font-semibold block">Issuing Organization</span>
                  <span className="text-sm font-bold text-slate-800">{cert.ngoName}</span>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl">
                  <span className="text-[11px] text-slate-400 font-semibold block">Verified Hours</span>
                  <span className="text-sm font-bold text-indigo-700">{cert.totalVerifiedHours} Hours Completed</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-rose-200 p-8 text-center space-y-3 max-w-md mx-auto">
              <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Certificate Not Found</h3>
              <p className="text-xs text-slate-500">
                No verified certificate record matches the ID &ldquo;{searchId}&rdquo;. Please verify the code and try again.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Quick Lookup Examples */}
      {!searched && sampleCertificates.length > 0 && (
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-6 space-y-3">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <Award className="w-4 h-4 text-primary" /> Recently Verified Platform Certificates (Click to test)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {sampleCertificates.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setSearchId(c.id);
                  setCert(c);
                  setSearched(true);
                }}
                className="p-3 bg-white border border-slate-200 rounded-xl text-left hover:border-primary transition-colors space-y-1"
              >
                <div className="text-[11px] font-mono text-primary font-bold truncate">{c.id}</div>
                <div className="text-xs font-semibold text-slate-800 truncate">{c.activityName}</div>
                <div className="text-[11px] text-slate-500 truncate">{c.volunteerName} ({c.totalVerifiedHours} hrs)</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
