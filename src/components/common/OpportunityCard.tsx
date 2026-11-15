"use client";

import React, { useState } from "react";
import { VolunteerEvent } from "@/types";
import { Calendar, Clock, MapPin, Users, Award, ArrowRight } from "lucide-react";
import Link from "next/link";
import ApplyModal from "./ApplyModal";

interface OpportunityCardProps {
  event: VolunteerEvent;
  onApplySuccess?: () => void;
}

export default function OpportunityCard({ event, onApplySuccess }: OpportunityCardProps) {
  const [applyModalOpen, setApplyModalOpen] = useState(false);

  const isFull = event.registeredCount >= event.requiredVolunteers;
  const isCompleted = event.status === "completed";
  const progressPercent = Math.min(
    100,
    Math.round((event.registeredCount / event.requiredVolunteers) * 100)
  );

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-subtle hover:shadow-card hover:-translate-y-1 transition-all flex flex-col h-full group">
        {/* Card Image & Badges */}
        <div className="relative h-48 w-full overflow-hidden bg-slate-100">
          <img
            src={
              event.bannerImage ||
              "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&auto=format&fit=crop&q=80"
            }
            alt={event.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

          {/* Category Pill */}
          <span className="absolute top-3 left-3 bg-white/95 backdrop-blur text-primary font-semibold text-xs px-2.5 py-1 rounded-full shadow-sm">
            {event.category}
          </span>

          {/* Status Badge */}
          <span
            className={`absolute top-3 right-3 text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm ${
              isCompleted
                ? "bg-slate-800 text-slate-200"
                : isFull
                ? "bg-rose-500 text-white"
                : "bg-emerald-600 text-white"
            }`}
          >
            {isCompleted ? "Completed" : isFull ? "Fully Booked" : "Open for Signup"}
          </span>

          {/* Host NGO badge at bottom of image */}
          <div className="absolute bottom-3 left-3 flex items-center gap-2 text-white">
            {event.ngoLogo && (
              <img
                src={event.ngoLogo}
                alt={event.ngoName}
                className="w-6 h-6 rounded-full object-cover border border-white/40"
              />
            )}
            <span className="text-xs font-semibold drop-shadow">{event.ngoName}</span>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
          <div>
            <Link href={`/opportunities/${event.id}`}>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-primary transition-colors line-clamp-1">
                {event.title}
              </h3>
            </Link>
            <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
              {event.description}
            </p>
          </div>

          {/* Key Meta Badges */}
          <div className="space-y-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-medium">
                <Calendar className="w-3.5 h-3.5 text-primary" />
                {event.date}
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <Clock className="w-3.5 h-3.5 text-accent" />
                {event.durationHours} Hours Verified
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-500 truncate max-w-[180px]">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {event.city} ({event.locationType})
              </span>
              <span className="flex items-center gap-1 text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
                <Award className="w-3 h-3 text-emerald-600" /> Certificate
              </span>
            </div>
          </div>

          {/* Registration Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500 flex items-center gap-1">
                <Users className="w-3 h-3" />
                Spots Filled:
              </span>
              <span className="font-semibold text-slate-800">
                {event.registeredCount} / {event.requiredVolunteers} ({progressPercent}%)
              </span>
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  isFull ? "bg-rose-500" : progressPercent > 80 ? "bg-amber-500" : "bg-primary"
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Skills Required */}
          {event.skillsRequired && event.skillsRequired.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {event.skillsRequired.slice(0, 3).map((skill, idx) => (
                <span
                  key={idx}
                  className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-medium"
                >
                  {skill}
                </span>
              ))}
              {event.skillsRequired.length > 3 && (
                <span className="text-[10px] text-slate-400 font-medium">
                  +{event.skillsRequired.length - 3} more
                </span>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="pt-2 flex items-center gap-2">
            <Link
              href={`/opportunities/${event.id}`}
              className="flex-1 py-2 px-3 text-center border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1"
            >
              Details <ArrowRight className="w-3 h-3" />
            </Link>

            {!isCompleted ? (
              <button
                onClick={() => setApplyModalOpen(true)}
                disabled={isFull}
                className={`py-2 px-4 rounded-xl text-xs font-semibold text-white shadow-sm transition-all ${
                  isFull
                    ? "bg-slate-400 cursor-not-allowed"
                    : "bg-primary hover:bg-primary-dark"
                }`}
              >
                {isFull ? "Full" : "Apply"}
              </button>
            ) : (
              <span className="py-2 px-3 text-[11px] font-semibold text-slate-400 bg-slate-100 rounded-xl">
                Ended
              </span>
            )}
          </div>
        </div>
      </div>

      <ApplyModal
        event={event}
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        onSuccess={() => {
          if (onApplySuccess) onApplySuccess();
        }}
      />
    </>
  );
}
