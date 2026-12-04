"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  useRealtimeCampaigns,
  useRealtimeEventRegistrations,
  useRealtimeVolunteerHours,
  useRealtimeCertificates,
} from "@/hooks/useRealtime";
import { firestoreEventRegistrations, firestoreAuditLogs } from "@/lib/firestoreService";
import AnnouncementBanner from "@/components/common/AnnouncementBanner";
import Link from "next/link";
import {
  Calendar,
  Users,
  Clock,
  Award,
  PlusCircle,
  CheckCircle,
  ArrowRight,
  ShieldCheck,
  Check,
  X,
  Hourglass,
  CheckCircle2,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

export default function NgoDashboardOverview() {
  const { user, ngo } = useAuth();
  const currentNgoId = ngo?.id || user?.ngoId;
  const currentNgoName = ngo?.name || user?.displayName || "Partner Organization";

  const { events } = useRealtimeCampaigns(currentNgoId);
  const { registrations } = useRealtimeEventRegistrations({ ngoId: currentNgoId });
  const { totalVerifiedHours } = useRealtimeVolunteerHours(undefined, { ngoId: currentNgoId });
  const { certificates } = useRealtimeCertificates(undefined, currentNgoId);

  const [actionSuccess, setActionSuccess] = useState(null);
  const [actionError, setActionError] = useState(null);

  const metrics = useMemo(() => {
    const pending = registrations.filter((r) => r.status === "Pending");
    const accepted = registrations.filter((r) => r.status === "Approved");
    const rejected = registrations.filter((r) => r.status === "Rejected");
    const completed = registrations.filter((r) => r.status === "Completed");
    const uniqueVolunteers = new Set(registrations.map((r) => r.volunteerId).filter(Boolean)).size;

    return {
      totalEvents: events.length,
      totalRegisteredVolunteers: uniqueVolunteers,
      pendingApps: pending,
      pendingCount: pending.length,
      acceptedCount: accepted.length,
      rejectedCount: rejected.length,
      completedCount: completed.length,
      totalHours: totalVerifiedHours,
      certsGenerated: certificates.filter((c) => c.status !== "Revoked").length,
    };
  }, [events, registrations, totalVerifiedHours, certificates]);

  const isNgoVerified = ngo?.status === "verified" || ngo?.status === "active";

  const handleQuickAction = async (reg, nextStatus) => {
    setActionError(null);
    if (!isNgoVerified) {
      setActionError("Your NGO must be verified by an administrator before reviewing applications.");
      return;
    }
    const res = await firestoreEventRegistrations.updateStatus(
      reg.registrationId || reg.id,
      nextStatus,
      nextStatus === "Approved"
        ? "Accepted by host NGO. Please arrive 10 minutes early."
        : "Application reviewed by NGO.",
      user?.displayName || currentNgoName
    );
    if (res.success) {
      await firestoreAuditLogs.log({
        actorId: user?.uid,
        actorName: currentNgoName,
        actorRole: "ngo",
        action: `REGISTRATION_${nextStatus.toUpperCase()}`,
        targetType: "eventRegistration",
        targetId: reg.id,
        targetName: `${reg.volunteerName} - ${reg.eventName}`,
      });
      setActionSuccess(`Application for ${reg.volunteerName} marked as ${nextStatus}!`);
      setTimeout(() => setActionSuccess(null), 3500);
    } else {
      setActionError(res.message);
    }
  };

  const chartData = events.slice(0, 6).map((e) => ({
    name: e.title.length > 18 ? e.title.substring(0, 16) + "..." : e.title,
    registered: e.registeredCount || 0,
    capacity: e.requiredVolunteers || 0,
  }));

  return (
    <div className="space-y-7">
      <AnnouncementBanner role="ngo" />

      {/* Welcome Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={
              ngo?.logo ||
              "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=150&auto=format&fit=crop&q=80"
            }
            alt={currentNgoName}
            className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shadow-sm"
          />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {currentNgoName}
              </h1>
              {isNgoVerified ? (
                <span className="py-1 bg-indigo-50 text-indigo-700 rounded-full inline-flex items-center gap-1 text-[11px] font-bold border border-indigo-200 px-2.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" /> Verified NGO
                </span>
              ) : (
                <span className="py-1 bg-amber-50 text-amber-700 rounded-full text-[11px] font-bold border border-amber-200 px-2.5 uppercase">
                  {ngo?.status || "Pending"}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {ngo?.city || ngo?.location || "Community Partner"} · Dedicated Volunteer &amp; Impact Console
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/ngo/events/new"
            className="px-4 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" /> Create New Event
          </Link>
          <Link
            href="/dashboard/ngo/attendance"
            className="px-4 py-2.5 bg-accent hover:bg-accent-hover text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5"
          >
            <CheckCircle className="w-4 h-4" /> Manage Time &amp; Hours
          </Link>
        </div>
      </div>

      {actionSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {actionError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
          {actionError}
        </div>
      )}

      {/* 8 Live NGO KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Events Created</span>
            <Calendar className="w-4 h-4 text-primary" />
          </div>
          <div className="mt-3 text-2xl font-extrabold text-slate-900">{metrics.totalEvents}</div>
          <Link href="/dashboard/ngo/events" className="text-[11px] text-primary font-semibold hover:underline">
            Manage events →
          </Link>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Registered Volunteers</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-3 text-2xl font-extrabold text-slate-900">{metrics.totalRegisteredVolunteers}</div>
          <span className="text-[11px] text-slate-500">{registrations.length} total applications</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Pending Applications</span>
            <Hourglass className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-3 text-2xl font-extrabold text-amber-700">{metrics.pendingCount}</div>
          <Link href="/dashboard/ngo/applications" className="text-[11px] text-primary font-semibold hover:underline">
            Review queue →
          </Link>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Accepted Volunteers</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-3 text-2xl font-extrabold text-emerald-700">{metrics.acceptedCount}</div>
          <span className="text-[11px] text-slate-500">Active participants</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Rejected Applications</span>
            <X className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-3 text-2xl font-extrabold text-rose-700">{metrics.rejectedCount}</div>
          <span className="text-[11px] text-slate-500">Declined</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Completed Volunteers</span>
            <CheckCircle className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-3 text-2xl font-extrabold text-indigo-700">{metrics.completedCount}</div>
          <span className="text-[11px] text-slate-500">Verified completion</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Volunteering Hours</span>
            <Clock className="w-4 h-4 text-accent" />
          </div>
          <div className="mt-3 text-2xl font-extrabold text-slate-900">{metrics.totalHours}</div>
          <Link href="/dashboard/ngo/attendance" className="text-[11px] text-accent font-semibold hover:underline">
            Track attendance →
          </Link>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Certificates Generated</span>
            <Award className="w-4 h-4 text-purple-600" />
          </div>
          <div className="mt-3 text-2xl font-extrabold text-purple-700">{metrics.certsGenerated}</div>
          <Link href="/dashboard/ngo/certificates" className="text-[11px] text-primary font-semibold hover:underline">
            Generate certificates →
          </Link>
        </div>
      </div>

      {/* Chart + Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Event Volunteer Capacity</h3>
              <p className="text-xs text-slate-500">Registered volunteers vs total seat capacity</p>
            </div>
          </div>

          <div className="h-64 w-full pt-4">
            {chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No events created yet. Click &ldquo;Create New Event&rdquo; to begin recruiting volunteers.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#4338CA",
                      color: "#fff",
                      borderRadius: "8px",
                      fontSize: "12px",
                      border: "none",
                    }}
                    itemStyle={{ color: "#fff" }}
                  />
                  <Bar dataKey="registered" fill="#4338CA" name="Registered" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="capacity" fill="#E2E8F0" name="Capacity" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle space-y-3 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Coordinator Workflows</h3>
            <p className="text-xs text-slate-500">Manage your organization&apos;s volunteer lifecycle</p>
          </div>
          <div className="space-y-2.5">
            <Link
              href="/dashboard/ngo/applications"
              className="p-3 bg-slate-50 hover:bg-indigo-50/60 rounded-xl border border-slate-200 flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <Users className="w-5 h-5 text-primary" />
                <div>
                  <div className="text-xs font-bold text-slate-800">Volunteer Applications</div>
                  <div className="text-[10px] text-slate-400">{metrics.pendingCount} pending review</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-primary" />
            </Link>

            <Link
              href="/dashboard/ngo/attendance"
              className="p-3 bg-slate-50 hover:bg-indigo-50/60 rounded-xl border border-slate-200 flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-accent" />
                <div>
                  <div className="text-xs font-bold text-slate-800">Time &amp; Attendance</div>
                  <div className="text-[10px] text-slate-400">Check-in, check-out &amp; verify hours</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-primary" />
            </Link>

            <Link
              href="/dashboard/ngo/certificates"
              className="p-3 bg-slate-50 hover:bg-indigo-50/60 rounded-xl border border-slate-200 flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <Award className="w-5 h-5 text-purple-600" />
                <div>
                  <div className="text-xs font-bold text-slate-800">Generate Certificates</div>
                  <div className="text-[10px] text-slate-400">Preview &amp; issue PDF credentials</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-primary" />
            </Link>
          </div>

          <Link href="/dashboard/ngo/profile" className="text-center text-xs font-semibold text-primary hover:underline">
            Edit NGO Public Profile →
          </Link>
        </div>
      </div>

      {/* Pending Applications Queue */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Pending Volunteer Applications ({metrics.pendingCount})
            </h3>
            <p className="text-xs text-slate-500">
              Accept or reject registrations for your organization&apos;s events
            </p>
          </div>
          <Link href="/dashboard/ngo/applications" className="text-xs font-semibold text-primary hover:underline">
            Open Full Applications Console →
          </Link>
        </div>

        {metrics.pendingApps.length === 0 ? (
          <div className="p-10 text-center text-slate-400 text-xs">
            No pending volunteer applications awaiting review right now.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-6">Volunteer</th>
                  <th className="py-3 px-6">Event</th>
                  <th className="py-3 px-6">Registered On</th>
                  <th className="py-3 px-6">Motivation</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics.pendingApps.slice(0, 6).map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-50/60">
                    <td className="py-4 px-6">
                      <div className="font-bold text-slate-900">{reg.volunteerName}</div>
                      <div className="text-[11px] text-slate-400">{reg.email}</div>
                    </td>
                    <td className="py-4 px-6 font-medium text-slate-700">{reg.eventName}</td>
                    <td className="py-4 px-6 text-slate-500">
                      {reg.registrationDate ? new Date(reg.registrationDate).toLocaleDateString() : "—"}
                    </td>
                    <td className="py-4 px-6 max-w-xs text-slate-600 italic truncate">
                      &ldquo;{reg.motivationStatement || "—"}&rdquo;
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleQuickAction(reg, "Approved")}
                          className="px-3 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-semibold flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> Accept
                        </button>
                        <button
                          onClick={() => handleQuickAction(reg, "Rejected")}
                          className="px-3 py-1.5 border border-slate-200 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
