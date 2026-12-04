"use client";

import React, { useState, useMemo } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useRealtimeCampaign, useRealtimeNgo, useRealtimeApplications, useRealtimeEventRegistrations } from "@/hooks/useRealtime";
import ApplyModal from "@/components/common/ApplyModal";
import Link from "next/link";
import {
  Calendar,
  Clock,
  MapPin,
  Award,
  ShieldCheck,
  ArrowLeft,
  Share2,
  CheckCircle2,
  Check,
  AlertCircle,
} from "lucide-react";

export default function OpportunityDetailsPage() {
  const params = useParams();
  const { user } = useAuth();
  const eventId = params.id;

  const { event } = useRealtimeCampaign(eventId);
  const { ngo } = useRealtimeNgo(event?.ngoId);
  const { applications } = useRealtimeApplications({ volunteerId: user?.uid });
  const { registrations } = useRealtimeEventRegistrations({ volunteerId: user?.uid });
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const existingRegistration = useMemo(() => {
    return registrations.find((r) => r.eventId === eventId) || applications.find((a) => a.eventId === eventId);
  }, [registrations, applications, eventId]);

  const hasApplied = Boolean(existingRegistration);

  if (!event) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-800">Opportunity Not Found</h2>
        <p className="text-xs text-slate-500">The requested event could not be found or has been removed.</p>
        <Link
          href="/opportunities"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-lg text-xs font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Directory
        </Link>
      </div>
    );
  }

  const isFull = event.registeredCount >= event.requiredVolunteers;
  const isCompleted = event.status === "completed";
  const progressPercent = Math.min(
    100,
    Math.round((event.registeredCount / event.requiredVolunteers) * 100)
  );

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top back button & category */}
      <div className="flex items-center justify-between">
        <Link
          href="/opportunities"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Opportunities
        </Link>

        <button
          onClick={handleShare}
          className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-primary px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-indigo-600" /> : <Share2 className="w-3.5 h-3.5" />}
          <span>{copied ? "Link Copied!" : "Share Event"}</span>
        </button>
      </div>

      {/* Hero Banner Card */}
      <div className="relative h-64 sm:h-96 rounded-3xl overflow-hidden shadow-card bg-slate-900">
        <img
          src={
            event.bannerImage ||
            "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=1200&auto=format&fit=crop&q=80"
          }
          alt={event.title}
          className="w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

        <div className="absolute bottom-6 left-6 right-6 text-white space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-primary text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">
              {event.category}
            </span>
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full shadow-sm ${
                isCompleted
                  ? "bg-slate-800 text-slate-200"
                  : isFull
                  ? "bg-rose-500 text-white"
                  : "bg-indigo-600 text-white"
              }`}
            >
              {isCompleted ? "Event Completed" : isFull ? "Capacity Reached" : "Open for Registration"}
            </span>
            <span className="text-xs bg-white/20 backdrop-blur text-white px-3 py-1 rounded-full">
              Deadline: {event.applicationDeadline}
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">{event.title}</h1>

          <div className="flex items-center gap-3 text-xs sm:text-sm text-indigo-100">
            <span>Hosted by <strong className="text-white">{event.ngoName}</strong></span>
          </div>
        </div>
      </div>

      {/* Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Details, perks, skills */}
        <div className="lg:col-span-2 space-y-8">
          {/* Key Event Highlights Row */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-subtle grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="space-y-1">
              <span className="text-[11px] text-slate-400 font-semibold uppercase block">Date</span>
              <p className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-primary shrink-0" />
                {event.date}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] text-slate-400 font-semibold uppercase block">Schedule</span>
              <p className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-accent shrink-0" />
                {event.startTime} - {event.endTime}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] text-slate-400 font-semibold uppercase block">Service Hours</span>
              <p className="text-xs sm:text-sm font-bold text-primary flex items-center gap-1.5">
                <Award className="w-4 h-4 text-indigo-600 shrink-0" />
                {event.durationHours} Hours Verified
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] text-slate-400 font-semibold uppercase block">Format</span>
              <p className="text-xs sm:text-sm font-bold text-slate-900 capitalize flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                {event.locationType}
              </p>
            </div>
          </div>

          {/* Description */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-subtle space-y-4">
            <h2 className="text-lg font-bold text-slate-900">About this Volunteering Initiative</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {event.description}
            </p>

            {event.prerequisites && (
              <div className="mt-4 p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-1">
                <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  Prerequisites & Guidelines
                </h4>
                <p className="text-xs text-amber-800">{event.prerequisites}</p>
              </div>
            )}
          </div>

          {/* Required Skills & Perks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-subtle space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Skills & Competencies</h3>
              <div className="flex flex-wrap gap-1.5">
                {event.skillsRequired.map((skill, i) => (
                  <span
                    key={i}
                    className="text-xs bg-slate-100 text-slate-700 px-3 py-1 rounded-lg font-medium"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-subtle space-y-3">
              <h3 className="text-sm font-bold text-slate-900">What Volunteers Receive</h3>
              <div className="space-y-2">
                {event.perks?.map((perk, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>{perk}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Location Map Preview Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-subtle space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Location & Venue</h3>
            <div className="flex items-start gap-2 text-xs text-slate-700">
              <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900">{event.address}</p>
                <p className="text-slate-500">{event.city}</p>
              </div>
            </div>
            {/* Visual stylised map placeholder */}
            <div className="h-44 bg-slate-100 rounded-xl border border-slate-200 overflow-hidden relative flex items-center justify-center">
              <div className="text-center space-y-1">
                <MapPin className="w-8 h-8 text-primary mx-auto animate-bounce" />
                <p className="text-xs font-semibold text-slate-700">{event.address}, {event.city}</p>
                <p className="text-[10px] text-slate-400">Coordinates verified by Host Organization</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Application Card & Host NGO Card */}
        <div className="space-y-6">
          {/* Application Action Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-subtle space-y-5 sticky top-20">
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-500 font-medium">Volunteers Registered</span>
                <span className="font-bold text-slate-900">
                  {event.registeredCount} / {event.requiredVolunteers} spots
                </span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    isFull ? "bg-rose-500" : progressPercent > 80 ? "bg-amber-500" : "bg-primary"
                  }`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {event.requiredVolunteers - event.registeredCount > 0
                  ? `${event.requiredVolunteers - event.registeredCount} spots remaining`
                  : "All available seats have been filled"}
              </p>
            </div>

            {hasApplied ? (
              <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl space-y-2 text-center">
                <CheckCircle2 className="w-6 h-6 text-indigo-600 mx-auto" />
                <p className="text-xs font-bold text-indigo-900">
                  Registered ({existingRegistration?.status || "Pending"})
                </p>
                <p className="text-[11px] text-indigo-700">
                  View your registration status and certificate eligibility in your volunteer dashboard.
                </p>
                <Link
                  href="/dashboard/volunteer"
                  className="inline-block mt-1 text-xs text-primary font-bold hover:underline"
                >
                  Go to Dashboard →
                </Link>
              </div>
            ) : isCompleted ? (
              <button
                disabled
                className="w-full py-3 bg-slate-100 text-slate-400 font-semibold text-xs rounded-xl cursor-not-allowed"
              >
                Event has Concluded
              </button>
            ) : isFull ? (
              <button
                disabled
                className="w-full py-3 bg-rose-50 text-rose-600 font-semibold text-xs rounded-xl border border-rose-200 cursor-not-allowed"
              >
                Event Fully Booked
              </button>
            ) : (
              <button
                onClick={() => setApplyModalOpen(true)}
                className="w-full py-3.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-900/10 transition-all transform hover:-translate-y-0.5"
              >
                Apply as Volunteer Now
              </button>
            )}

            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                <span>Attendance recorded upon arrival</span>
              </div>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-accent" />
                <span>Verified PDF Certificate upon completion</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary" />
                <span>Zero registration fees</span>
              </div>
            </div>
          </div>

          {/* Host NGO Profile Preview Card */}
          {ngo && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-subtle space-y-4">
              <div className="flex items-center gap-3">
                <img
                  src={ngo.logo}
                  alt={ngo.name}
                  className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                />
                <div>
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1">
                    {ngo.name}
                    <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  </h4>
                  <p className="text-[11px] text-slate-500">{ngo.city}, {ngo.state}</p>
                </div>
              </div>

              <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                {ngo.mission}
              </p>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">{ngo.totalEventsHosted || 0} Events Hosted</span>
                <Link
                  href={`/ngos/${ngo.id}`}
                  className="text-primary font-bold hover:underline"
                >
                  View Profile →
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      <ApplyModal
        event={event}
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
      />
    </div>
  );
}
