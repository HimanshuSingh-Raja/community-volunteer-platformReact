"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { store } from "@/lib/store";
import { firestoreCertificates, isFirestoreReady } from "@/lib/firestoreService";
import { realtimeBus } from "@/lib/realtimeSync";
import {
  ShieldCheck,
  Download,
  Search,
  CheckCircle2,
  Calendar,
  Clock,
  AlertTriangle,
  Share2,
  Check,
} from "lucide-react";
import { generateCertificatePDF } from "@/lib/pdfGenerator";
import Link from "next/link";

export default function CertificateVerificationPage() {
  const params = useParams();
  const router = useRouter();
  const idFromUrl = params.id || "";

  const [inputSearchId, setInputSearchId] = useState(idFromUrl);
  const [cert, setCert] = useState(null);
  const [searched, setSearched] = useState(false);
  const [copied, setCopied] = useState(false);

  const performLookup = async (lookupId) => {
    if (!lookupId) return;
    setSearched(true);
    const local = store.getCertificateById(lookupId);
    if (local) {
      setCert(local);
    }

    if (isFirestoreReady()) {
      try {
        const remote = await firestoreCertificates.get(lookupId);
        if (remote) {
          setCert(remote);
        } else if (!local) {
          setCert(null);
        }
      } catch (e) {
        console.warn("Firestore certificate lookup notice:", e);
      }
    }
  };

  useEffect(() => {
    if (idFromUrl) {
      setInputSearchId(idFromUrl);
      performLookup(idFromUrl);

      const unsubBus = realtimeBus.subscribe("certificates:changed", () => {
        performLookup(idFromUrl);
      });

      let unsubFirestore;
      if (isFirestoreReady()) {
        unsubFirestore = firestoreCertificates.subscribe(idFromUrl, (remoteCert) => {
          if (remoteCert) setCert(remoteCert);
        });
      }

      return () => {
        unsubBus();
        if (unsubFirestore) unsubFirestore();
      };
    }
  }, [idFromUrl]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (inputSearchId.trim()) {
      router.push(`/verify-certificate/${inputSearchId.trim()}`);
      performLookup(inputSearchId.trim());
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {/* Header & Verification Search */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4 text-indigo-600" />
          <span>Official Public Credential Registry</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Verify Volunteer Certificate
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto">
          Enter any certificate ID to instantly authenticate service hours, issuing organization integrity, and completion date.
        </p>

        {/* Search input bar */}
        <form onSubmit={handleSearchSubmit} className="max-w-md mx-auto pt-2 flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={inputSearchId}
              onChange={(e) => setInputSearchId(e.target.value)}
              placeholder="e.g. CERT-2026-GEF-1049"
              className="w-full pl-9 pr-3 py-2.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800 font-mono shadow-subtle"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
          >
            Verify
          </button>
        </form>
      </div>

      {/* Result Container */}
      {cert ? (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-elevated overflow-hidden animate-in fade-in duration-200">
          {/* Top Verification Status Banner */}
          {cert.status === "Revoked" ? (
            <div className="bg-rose-700 text-white p-6 sm:p-8 text-center space-y-2 relative overflow-hidden">
              <div className="w-14 h-14 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-2 border border-white/20">
                <AlertTriangle className="w-8 h-8 text-rose-200" />
              </div>
              <span className="text-xs uppercase tracking-widest text-rose-200 font-bold">
                Credential Revoked
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                This Certificate Is No Longer Valid
              </h2>
              <p className="text-xs text-rose-100 max-w-md mx-auto">
                {cert.revocationReason || "This credential was revoked by platform administrators."}
              </p>
            </div>
          ) : (
            <div className="bg-indigo-700 text-white p-6 sm:p-8 text-center space-y-2 relative overflow-hidden">
              <div className="w-14 h-14 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-2 border border-white/20">
                <CheckCircle2 className="w-8 h-8 text-indigo-200" />
              </div>
              <span className="text-xs uppercase tracking-widest text-indigo-200 font-bold">
                Verification Successful
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                Official Credential Authenticated
              </h2>
              <p className="text-xs text-indigo-100 max-w-md mx-auto">
                This certificate was issued by an authenticated NGO partner and corresponds to verified volunteer attendance.
              </p>
            </div>
          )}

          {/* Certificate Credential Details */}
          <div className="p-6 sm:p-10 space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-6 border-b border-slate-100">
              <div className="space-y-1">
                <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider block">
                  Credential Recipient
                </span>
                <p className="text-xl font-bold text-slate-900">{cert.volunteerName}</p>
                <p className="text-xs text-slate-500">{cert.volunteerEmail}</p>
              </div>

              <div className="space-y-1 sm:text-right">
                <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider block">
                  Issuing Organization
                </span>
                <p className="text-xl font-bold text-slate-900 flex items-center sm:justify-end gap-1.5">
                  {cert.ngoName}
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                </p>
                <p className="text-xs text-slate-500">Verified Platform NGO Partner</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider block">
                  Volunteering Initiative
                </span>
                <p className="text-lg font-bold text-primary">&ldquo;{cert.activityName}&rdquo;</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                    Verified Hours
                  </span>
                  <span className="text-sm font-bold text-slate-900 flex items-center gap-1 mt-0.5">
                    <Clock className="w-3.5 h-3.5 text-accent" />
                    {cert.totalVerifiedHours} Hours
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                    Completion Date
                  </span>
                  <span className="text-sm font-bold text-slate-900 flex items-center gap-1 mt-0.5">
                    <Calendar className="w-3.5 h-3.5 text-primary" />
                    {new Date(cert.completionDate).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                    Serial ID
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-800 mt-0.5 block truncate">
                    {cert.id}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                    Security Code
                  </span>
                  <span className="font-mono text-xs font-bold text-indigo-700 mt-0.5 block truncate">
                    {cert.verificationCode}
                  </span>
                </div>
              </div>
            </div>

            {cert.skillsDemonstrated && cert.skillsDemonstrated.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-700 block">
                  Demonstrated Competencies:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {cert.skillsDemonstrated.map((s, idx) => (
                    <span
                      key={idx}
                      className="text-xs bg-indigo-50 text-indigo-800 border border-indigo-200 px-3 py-1 rounded-full font-medium"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <button
                onClick={() => generateCertificatePDF(cert)}
                className="w-full sm:w-auto px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold shadow-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" /> Download Official PDF
              </button>

              <div className="flex items-center gap-3">
                <button
                  onClick={handleCopy}
                  className="px-4 py-2.5 text-xs text-slate-600 hover:text-slate-900 border border-slate-200 rounded-xl flex items-center gap-1.5 bg-white"
                >
                  {copied ? <Check className="w-4 h-4 text-indigo-600" /> : <Share2 className="w-4 h-4" />}
                  <span>{copied ? "Link Copied!" : "Copy Share Link"}</span>
                </button>

                <Link
                  href="/opportunities"
                  className="text-xs text-primary font-semibold hover:underline"
                >
                  Browse opportunities →
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : searched ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-card space-y-4 max-w-md mx-auto">
          <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Certificate Not Found</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            No active certificate matching ID <strong className="text-slate-800 font-mono">{inputSearchId}</strong> was located in our authenticated registry. Please verify the ID for typographical errors.
          </p>
          <div className="pt-2">
            <button
              onClick={() => performLookup("CERT-2026-GEF-1049")}
              className="text-xs text-primary font-semibold hover:underline block mx-auto"
            >
              Try sample certificate: CERT-2026-GEF-1049
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
