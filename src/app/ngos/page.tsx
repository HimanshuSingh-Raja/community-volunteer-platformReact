"use client";

import React, { useState } from "react";
import { useRealtimeNgos } from "@/hooks/useRealtime";
import Link from "next/link";
import { Building2, Search, ShieldCheck, MapPin, ArrowRight, HeartHandshake } from "lucide-react";

export default function NgosPage() {
  const { ngos: allNgos } = useRealtimeNgos();
  const [search, setSearch] = useState("");
  const [selectedCause, setSelectedCause] = useState("All");

  const causes = [
    "All",
    "Environment",
    "Education",
    "Healthcare",
    "Animal Welfare",
    "Community Development",
    "Elderly Care",
  ];

  // Only show verified NGOs on public directory
  const ngos = allNgos.filter((n) => n.status === "verified");

  const filteredNgos = ngos.filter((n) => {
    const matchCause = selectedCause === "All" || n.causes.includes(selectedCause);
    const matchSearch =
      search === "" ||
      n.name.toLowerCase().includes(search.toLowerCase()) ||
      n.city.toLowerCase().includes(search.toLowerCase()) ||
      n.description.toLowerCase().includes(search.toLowerCase());
    return matchCause && matchSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
          <Building2 className="w-4 h-4" /> Partner Organizations
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Verified Non-Profit Organizations
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
          Browse authenticated non-profits and community associations creating tangible social impact in our neighborhoods.
        </p>
      </div>

      {/* Search & Filter */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-subtle flex flex-col sm:flex-row gap-3 items-center">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search NGOs by name, city, or cause..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
          />
        </div>

        <select
          value={selectedCause}
          onChange={(e) => setSelectedCause(e.target.value)}
          className="w-full sm:w-52 py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-primary"
        >
          {causes.map((c) => (
            <option key={c} value={c}>
              {c === "All" ? "All Social Causes" : c}
            </option>
          ))}
        </select>
      </div>

      {/* Grid of NGOs */}
      {filteredNgos.length === 0 ? (
        <div className="bg-white rounded-2xl p-16 text-center border border-slate-200 space-y-3">
          <HeartHandshake className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No organizations found</h3>
          <p className="text-xs text-slate-500">Try adjusting your search terms or filter selection.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredNgos.map((ngo) => (
            <div
              key={ngo.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-subtle hover:shadow-card hover:-translate-y-1 transition-all flex flex-col justify-between"
            >
              {/* Cover Banner */}
              <div className="h-32 bg-slate-200 relative overflow-hidden">
                <img
                  src={
                    ngo.coverImage ||
                    "https://images.unsplash.com/photo-1448375240586-882707db888b?w=600&auto=format&fit=crop&q=80"
                  }
                  alt={ngo.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
              </div>

              {/* Body */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-start gap-3 -mt-10 mb-3 relative z-10">
                    <img
                      src={ngo.logo}
                      alt={ngo.name}
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-white shadow-md bg-white"
                    />
                    <div className="pt-5">
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 leading-snug">
                        {ngo.name}
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      </h3>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {ngo.city}, {ngo.state || "CA"}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {ngo.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mt-4">
                    {ngo.causes.map((c, i) => (
                      <span
                        key={i}
                        className="text-[10px] font-semibold bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Stats & Link */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[11px] text-slate-400 block">Total Impact</span>
                    <span className="font-bold text-primary">{ngo.totalHoursDelivered || 0} Hours Delivered</span>
                  </div>
                  <Link
                    href={`/ngos/${ngo.id}`}
                    className="inline-flex items-center gap-1 font-bold text-primary hover:underline text-xs"
                  >
                    View NGO <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
