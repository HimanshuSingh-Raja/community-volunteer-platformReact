"use client";

import React, { useState, useEffect } from "react";
import { store } from "@/lib/store";
import { NGO } from "@/types";
import Link from "next/link";
import {
  Building2,
  ShieldCheck,
  Search,
  Check,
  X,
  ExternalLink,
  ShieldAlert,
  MapPin,
} from "lucide-react";

export default function AdminNgosPage() {
  const [ngos, setNgos] = useState<NGO[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadData = () => {
    setNgos(store.getNgos());
  };

  useEffect(() => {
    loadData();
    window.addEventListener("cvp_store_updated", loadData);
    return () => window.removeEventListener("cvp_store_updated", loadData);
  }, []);

  const handleUpdateStatus = (id: string, name: string, status: "verified" | "rejected" | "pending") => {
    store.updateNgoStatus(id, status);
    setToastMessage(`Status for "${name}" updated to ${status.toUpperCase()}.`);
    setTimeout(() => setToastMessage(null), 3000);
    loadData();
  };

  const filtered = ngos.filter((n) => {
    const matchStatus = statusFilter === "All" || n.status === statusFilter;
    const matchSearch =
      searchTerm === "" ||
      n.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.contactEmail.toLowerCase().includes(searchTerm.toLowerCase());
    return matchStatus && matchSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          NGO Verification & Governance
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Review, authenticate, and manage organizations authorized to recruit volunteers and issue credentials.
        </p>
      </div>

      {toastMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2 animate-in fade-in duration-150">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-subtle flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search organization, email, or city..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-slate-500 font-medium">Filter Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-primary"
          >
            <option value="All">All NGOs ({ngos.length})</option>
            <option value="pending">Pending Review</option>
            <option value="verified">Verified Partners</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-6">NGO Name & Details</th>
                <th className="py-3 px-6">City</th>
                <th className="py-3 px-6">Impact Hours</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-right">Administrative Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((ngo) => (
                <tr key={ngo.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <img
                        src={ngo.logo}
                        alt={ngo.name}
                        className="w-10 h-10 rounded-xl object-cover border border-slate-200"
                      />
                      <div>
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          {ngo.name}
                          {ngo.status === "verified" && (
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">{ngo.contactEmail}</div>
                        {ngo.registrationNumber && (
                          <div className="text-[10px] text-slate-500 font-mono">
                            Reg: {ngo.registrationNumber}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-slate-600 font-medium">
                    {ngo.city}, {ngo.state || "CA"}
                  </td>
                  <td className="py-4 px-6">
                    <span className="font-bold text-primary">
                      {ngo.totalHoursDelivered || 0} Hours
                    </span>
                    <span className="text-[11px] text-slate-400 block">
                      {ngo.totalEventsHosted || 0} Events Hosted
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        ngo.status === "verified"
                          ? "bg-emerald-100 text-emerald-800"
                          : ngo.status === "pending"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {ngo.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right space-x-1.5">
                    {ngo.status !== "verified" && (
                      <button
                        onClick={() => handleUpdateStatus(ngo.id, ngo.name, "verified")}
                        className="px-2.5 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
                      >
                        Approve
                      </button>
                    )}
                    {ngo.status !== "rejected" && (
                      <button
                        onClick={() => handleUpdateStatus(ngo.id, ngo.name, "rejected")}
                        className="px-2.5 py-1.5 border border-slate-200 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold transition-colors"
                      >
                        Reject
                      </button>
                    )}
                    <Link
                      href={`/ngos/${ngo.id}`}
                      className="p-1.5 text-slate-400 hover:text-primary rounded-lg border border-slate-200 inline-block align-middle"
                      title="View public profile"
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
