"use client";

import React from "react";
import { useParams } from "next/navigation";
import { useRealtimeNgo, useRealtimeCampaigns } from "@/hooks/useRealtime";
import OpportunityCard from "@/components/common/OpportunityCard";
import Link from "next/link";
import {
  Building2,
  ShieldCheck,
  MapPin,
  Mail,
  Phone,
  Globe,
  Calendar,
  Users,
  Clock,
  ArrowLeft,
  Sparkles,
} from "lucide-react";

export default function NgoDetailsPage() {
  const params = useParams();
  const ngoId = params.id as string;

  const { ngo } = useRealtimeNgo(ngoId);
  const { events } = useRealtimeCampaigns(ngoId);

  if (!ngo) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-800">NGO Not Found</h2>
        <p className="text-xs text-slate-500">The requested organization profile does not exist.</p>
        <Link
          href="/ngos"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-lg text-xs font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to NGOs
        </Link>
      </div>
    );
  }

  const activeEvents = events.filter((e) => e.status !== "completed");
  const pastEvents = events.filter((e) => e.status === "completed");

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top back */}
      <Link
        href="/ngos"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-primary"
      >
        <ArrowLeft className="w-4 h-4" /> Back to NGO Directory
      </Link>

      {/* Profile Cover & Header */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-card">
        <div className="h-48 sm:h-64 bg-slate-900 relative">
          <img
            src={
              ngo.coverImage ||
              "https://images.unsplash.com/photo-1448375240586-882707db888b?w=1200&auto=format&fit=crop&q=80"
            }
            alt={ngo.name}
            className="w-full h-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        </div>

        <div className="px-6 sm:px-8 pb-8 pt-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-16 sm:-mt-20 mb-6">
            <div className="flex items-end gap-4">
              <img
                src={ngo.logo}
                alt={ngo.name}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-4 border-white shadow-lg bg-white shrink-0"
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">{ngo.name}</h1>
                  {ngo.status === "verified" ? (
                    <span className="p-1 bg-emerald-50 text-emerald-700 rounded-full flex items-center gap-1 text-[11px] font-bold border border-emerald-200 px-2">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Verified Partner
                    </span>
                  ) : (
                    <span className="p-1 bg-amber-50 text-amber-700 rounded-full text-[11px] font-bold border border-amber-200 px-2">
                      Verification Pending
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {ngo.location} · Founded {ngo.foundedYear || 2020}
                </p>
              </div>
            </div>

            {/* Causes tags */}
            <div className="flex flex-wrap gap-1.5">
              {ngo.causes.map((c, i) => (
                <span
                  key={i}
                  className="text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full font-semibold"
                >
                  {c}
                </span>
              ))}
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-3 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
            <div>
              <span className="text-[11px] text-slate-400 uppercase font-semibold block">
                Total Events Hosted
              </span>
              <span className="text-lg font-bold text-slate-900">{events.length}</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 uppercase font-semibold block">
                Volunteers Engaged
              </span>
              <span className="text-lg font-bold text-slate-900">{ngo.totalVolunteersEngaged || 0}+</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 uppercase font-semibold block">
                Verified Service Hours
              </span>
              <span className="text-lg font-bold text-primary">{ngo.totalHoursDelivered || 0} Hours</span>
            </div>
          </div>
        </div>
      </div>

      {/* Mission & Vision Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-subtle space-y-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" /> Mission & Vision
            </h3>
            <div className="space-y-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
              <div>
                <strong className="text-slate-800 block text-xs uppercase mb-1">Our Mission</strong>
                <p>{ngo.mission}</p>
              </div>
              <div>
                <strong className="text-slate-800 block text-xs uppercase mb-1">Our Vision</strong>
                <p>{ngo.vision}</p>
              </div>
            </div>
          </div>

          {/* Active Initiatives */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Active Volunteering Opportunities ({activeEvents.length})
              </h3>
            </div>

            {activeEvents.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-slate-200 text-xs text-slate-500">
                No active drives currently open for registration from this NGO.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {activeEvents.map((ev) => (
                  <OpportunityCard key={ev.id} event={ev} />
                ))}
              </div>
            )}
          </div>

          {/* Past Initiatives */}
          {pastEvents.length > 0 && (
            <div className="space-y-4 pt-4">
              <h3 className="text-base font-bold text-slate-800">
                Past Completed Activities ({pastEvents.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {pastEvents.map((ev) => (
                  <OpportunityCard key={ev.id} event={ev} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Contact Sidebar */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-subtle space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Organization Contact</h3>
            <div className="space-y-3 text-xs text-slate-600">
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-primary shrink-0" />
                <span className="truncate">{ngo.contactEmail}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-primary shrink-0" />
                <span>{ngo.contactPhone}</span>
              </div>
              {ngo.website && (
                <div className="flex items-center gap-2.5">
                  <Globe className="w-4 h-4 text-primary shrink-0" />
                  <a
                    href={ngo.website}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline truncate"
                  >
                    {ngo.website}
                  </a>
                </div>
              )}
              {ngo.registrationNumber && (
                <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-400">
                  Govt Reg ID: {ngo.registrationNumber}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
