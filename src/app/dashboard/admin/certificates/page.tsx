"use client";

import React, { useState, useEffect } from "react";
import { store } from "@/lib/store";
import { Certificate } from "@/types";
import { Award, Search, Download, ExternalLink, ShieldCheck } from "lucide-react";
import { generateCertificatePDF } from "@/lib/pdfGenerator";
import Link from "next/link";

export default function AdminCertificatesPage() {
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [search, setSearch] = useState("");

  const loadData = () => {
    setCertificates(store.getCertificates());
  };

  useEffect(() => {
    loadData();
    window.addEventListener("cvp_store_updated", loadData);
    return () => window.removeEventListener("cvp_store_updated", loadData);
  }, []);

  const filtered = certificates.filter(
    (c) =>
      c.id.toLowerCase().includes(search.toLowerCase()) ||
      c.volunteerName.toLowerCase().includes(search.toLowerCase()) ||
      c.ngoName.toLowerCase().includes(search.toLowerCase()) ||
      c.activityName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Platform Certificate Registry & Audit Log
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Cryptographically referenced registry of all volunteer certificates issued by partner NGOs.
        </p>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-subtle flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search certificate ID, volunteer, or NGO..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
          />
        </div>

        <span className="text-xs text-slate-500 font-medium">
          Total Issued: <strong className="text-slate-900">{certificates.length}</strong> certificates
        </span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-6">Certificate ID</th>
                <th className="py-3 px-6">Recipient Volunteer</th>
                <th className="py-3 px-6">Issuing NGO</th>
                <th className="py-3 px-6">Activity / Hours</th>
                <th className="py-3 px-6">Date Issued</th>
                <th className="py-3 px-6 text-right">Audit & Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((cert) => (
                <tr key={cert.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-4 px-6 font-mono text-[11px] font-bold text-emerald-800">
                    {cert.id}
                  </td>
                  <td className="py-4 px-6">
                    <div className="font-bold text-slate-900">{cert.volunteerName}</div>
                    <div className="text-[11px] text-slate-400">{cert.volunteerEmail}</div>
                  </td>
                  <td className="py-4 px-6 text-slate-700 font-semibold">{cert.ngoName}</td>
                  <td className="py-4 px-6">
                    <div className="font-medium text-slate-900">{cert.activityName}</div>
                    <span className="text-[11px] font-bold text-primary">
                      {cert.totalVerifiedHours} Hours Verified
                    </span>
                  </td>
                  <td className="py-4 px-6 text-slate-500">
                    {new Date(cert.issuedAt).toLocaleDateString()}
                  </td>
                  <td className="py-4 px-6 text-right space-x-2">
                    <button
                      onClick={() => generateCertificatePDF(cert)}
                      className="px-2.5 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1 shadow-sm transition-colors"
                      title="Download PDF"
                    >
                      <Download className="w-3.5 h-3.5" /> PDF
                    </button>
                    <Link
                      href={`/verify-certificate/${cert.id}`}
                      className="p-1.5 text-slate-500 hover:text-primary rounded-lg border border-slate-200 inline-block align-middle"
                      title="Verify publicly"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
