"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useRealtimePlatformConfig } from "@/hooks/useRealtime";
import { firestoreEvents, firestoreAuditLogs } from "@/lib/firestoreService";
import Link from "next/link";
import { ArrowLeft, PlusCircle, AlertCircle } from "lucide-react";

export default function CreateEventPage() {
  const router = useRouter();
  const { ngo, user } = useAuth();
  const { platformSettings } = useRealtimePlatformConfig();

  const currentNgoId = ngo?.id || user?.ngoId;
  const currentNgoName = ngo?.name || user?.displayName || "Partner NGO";
  const currentNgoLogo =
    ngo?.logo ||
    "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=150&auto=format&fit=crop&q=80";
  const isNgoVerified = ngo?.status === "verified" || ngo?.status === "active";

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Environment");
  const [date, setDate] = useState("2026-04-25");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("13:00");
  const [durationHours, setDurationHours] = useState(4);
  const [locationType, setLocationType] = useState("on-site");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState(ngo?.city || "San Francisco");
  const [requiredVolunteers, setRequiredVolunteers] = useState(20);
  const [applicationDeadline, setApplicationDeadline] = useState("2026-04-22");
  const [skillsRequired, setSkillsRequired] = useState("Teamwork, Outdoor Work");
  const [prerequisites, setPrerequisites] = useState(
    "Wear comfortable shoes. All safety gear provided."
  );
  const [bannerImage, setBannerImage] = useState(
    "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=1000&auto=format&fit=crop&q=80"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!isNgoVerified || !currentNgoId) {
      setError("Your NGO account must be verified by an Administrator before publishing events.");
      return;
    }

    setLoading(true);
    const approvalStatus = platformSettings?.requireEventApproval ? "pending" : "approved";

    const newEvent = {
      id: `event-${Date.now()}`,
      ngoId: currentNgoId,
      ngoName: currentNgoName,
      ngoLogo: currentNgoLogo,
      title,
      description,
      category,
      date,
      startTime,
      endTime,
      durationHours: Number(durationHours) || 4,
      locationType,
      address,
      city,
      requiredVolunteers: Number(requiredVolunteers) || 10,
      registeredCount: 0,
      attendedCount: 0,
      skillsRequired: skillsRequired
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      applicationDeadline,
      status: "upcoming",
      approvalStatus,
      bannerImage,
      prerequisites,
      perks: ["Verified PDF Certificate", "Refreshments & Snacks", "Platform Impact Badge"],
      contactEmail: user?.email || ngo?.contactEmail || "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const ok = await firestoreEvents.set(newEvent);
    setLoading(false);

    if (!ok) {
      setError("Failed to save event in Firestore. Ensure your NGO account is verified.");
      return;
    }

    await firestoreAuditLogs.log({
      actorId: user?.uid,
      actorName: currentNgoName,
      actorRole: "ngo",
      action: "NGO_EVENT_CREATED",
      targetType: "event",
      targetId: newEvent.id,
      targetName: newEvent.title,
    });

    router.push("/dashboard/ngo/events");
  };

  return (
    <div className="max-w-4xl space-y-6">
      <Link
        href="/dashboard/ngo/events"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-primary"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to My Events
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Publish New Volunteering Opportunity
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Create a community initiative to recruit volunteers and track verified service hours.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-subtle space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Event Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Coastal Cleanup & Dune Restoration"
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl bg-white"
            >
              <option value="Environment">Environment</option>
              <option value="Education">Education</option>
              <option value="Healthcare">Healthcare</option>
              <option value="Animal Welfare">Animal Welfare</option>
              <option value="Community Development">Community Development</option>
              <option value="Disaster Relief">Disaster Relief</option>
              <option value="Elderly Care">Elderly Care</option>
              <option value="Youth Mentorship">Youth Mentorship</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Detailed Description *
          </label>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Explain what volunteers will do and the impact they will create..."
            className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Event Date *</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Start Time</label>
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">End Time</label>
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Duration (Hours) *</label>
            <input
              type="number"
              min={1}
              max={24}
              required
              value={durationHours}
              onChange={(e) => setDurationHours(Number(e.target.value))}
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Format</label>
            <select
              value={locationType}
              onChange={(e) => setLocationType(e.target.value)}
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl bg-white"
            >
              <option value="on-site">On-Site</option>
              <option value="remote">Remote (Virtual)</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Venue / Address *</label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. 500 Golden Gate Ave"
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Seat Capacity *</label>
            <input
              type="number"
              min={1}
              required
              value={requiredVolunteers}
              onChange={(e) => setRequiredVolunteers(Number(e.target.value))}
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Application Deadline *</label>
            <input
              type="date"
              required
              value={applicationDeadline}
              onChange={(e) => setApplicationDeadline(e.target.value)}
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Required Skills</label>
            <input
              type="text"
              value={skillsRequired}
              onChange={(e) => setSkillsRequired(e.target.value)}
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Banner Image URL</label>
            <input
              type="url"
              value={bannerImage}
              onChange={(e) => setBannerImage(e.target.value)}
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Prerequisites / Instructions</label>
          <input
            type="text"
            value={prerequisites}
            onChange={(e) => setPrerequisites(e.target.value)}
            className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl"
          />
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
          <Link
            href="/dashboard/ngo/events"
            className="px-4 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading || !isNgoVerified}
            className="px-6 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-semibold shadow-sm flex items-center gap-1.5 disabled:opacity-50"
          >
            <PlusCircle className="w-4 h-4" />
            {loading ? "Publishing..." : "Publish Volunteering Event"}
          </button>
        </div>
      </form>
    </div>
  );
}
