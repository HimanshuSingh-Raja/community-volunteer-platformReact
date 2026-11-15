"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { store } from "@/lib/store";
import { VolunteerEvent, Application, Certificate } from "@/types";
import Link from "next/link";
import {
  Calendar,
  Users,
  Clock,
  Award,
  PlusCircle,
  CheckCircle,
  XCircle,
  ArrowRight,
  ShieldCheck,
  Check,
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
  const { ngo, user } = useAuth();
  const [events, setEvents] = useState<VolunteerEvent[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const currentNgoId = ngo ? ngo.id : "ngo-1";
  const currentNgoName = ngo ? ngo.name : "Green Earth Foundation";

  const loadData = () => {
    const evs = store.getNgoEvents(currentNgoId);
    setEvents(evs);
    setApplications(store.getNgoApplications(currentNgoId));
    setCertificates(store.getCertificates().filter((c) => c.ngoId === currentNgoId));
  };

  useEffect(() => {
    loadData();
    window.addEventListener("cvp_store_updated", loadData);
    return () => window.removeEventListener("cvp_store_updated", loadData);
  }, [ngo]);

  const pendingApps = applications.filter((a) => a.status === "pending");
  const approvedApps = applications.filter((a) => a.status === "approved");
  const completedApps = applications.filter((a) => a.status === "completed");

  const totalHoursDelivered =
    (ngo?.totalHoursDelivered || 3420) +
    completedApps.reduce((acc, a) => acc + (a.verifiedHours || 0), 0);

  const handleApprove = (appId: string) => {
    store.updateApplicationStatus(appId, "approved", "Welcome to the initiative! Please arrive 10 minutes early.");
    setActionSuccess("Application approved! Attendance record initialized.");
    setTimeout(() => setActionSuccess(null), 3000);
    loadData();
  };

  const handleReject = (appId: string) => {
    store.updateApplicationStatus(appId, "rejected", "Thank you for your interest. All required seats have been filled.");
    setActionSuccess("Application marked as rejected.");
    setTimeout(() => setActionSuccess(null), 3000);
    loadData();
  };

  // Recharts chart data: event volunteers
  const chartData = events.slice(0, 5).map((e) => ({
    name: e.title.length > 20 ? e.title.substring(0, 18) + "..." : e.title,
    registered: e.registeredCount,
    capacity: e.requiredVolunteers,
  }));

  return (
    <div className="space-y-8">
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
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {currentNgoName}
              </h1>
              {ngo?.status === "verified" ? (
                <span className="p-1 bg-emerald-50 text-emerald-700 rounded-full flex items-center gap-1 text-[11px] font-bold border border-emerald-200 px-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Verified NGO
                </span>
              ) : (
                <span className="p-1 bg-amber-50 text-amber-700 rounded-full text-[11px] font-bold border border-amber-200 px-2">
                  Verification Pending
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {ngo?.city || "San Francisco"}, CA · Organizing social initiatives & verifying civic impact
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/ngo/events/new"
            className="px-4 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <PlusCircle className="w-4 h-4" /> Create New Event
          </Link>
          <Link
            href="/dashboard/ngo/attendance"
            className="px-4 py-2.5 bg-accent hover:bg-accent-hover text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <CheckCircle className="w-4 h-4" /> Verify Hours
          </Link>
        </div>
      </div>

      {actionSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2 animate-in fade-in duration-150">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Hosted Events
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-primary flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-extrabold text-slate-900">{events.length}</span>
            <span className="text-xs text-slate-500 ml-1.5">Activities</span>
          </div>
          <Link href="/dashboard/ngo/events" className="mt-2 text-[11px] text-primary font-semibold hover:underline">
            Manage events →
          </Link>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Volunteers
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-extrabold text-slate-900">
              {applications.length + (ngo?.totalVolunteersEngaged || 840)}
            </span>
            <span className="text-xs text-slate-500 ml-1.5">Engaged</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            {pendingApps.length} pending review
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Hours Delivered
            </span>
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-accent flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-extrabold text-slate-900">
              {totalHoursDelivered.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500 ml-1.5">Hours verified</span>
          </div>
          <Link href="/dashboard/ngo/attendance" className="mt-2 text-[11px] text-accent font-semibold hover:underline">
            Verify pending hours →
          </Link>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Certificates
            </span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-extrabold text-slate-900">{certificates.length}</span>
            <span className="text-xs text-slate-500 ml-1.5">Issued</span>
          </div>
          <Link href="/dashboard/ngo/certificates" className="mt-2 text-[11px] text-primary font-semibold hover:underline">
            Issue certificates →
          </Link>
        </div>
      </div>

      {/* Analytics Chart & Quick Links */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Event Volunteer Participation</h3>
              <p className="text-xs text-slate-500">Registered volunteers vs total seat capacity</p>
            </div>
            <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg">
              Active Drives
            </span>
          </div>

          <div className="h-64 w-full pt-4">
            {chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No events hosted yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0F5132",
                      color: "#fff",
                      borderRadius: "8px",
                      fontSize: "12px",
                      border: "none",
                    }}
                    itemStyle={{ color: "#fff" }}
                  />
                  <Bar dataKey="registered" fill="#0F5132" name="Volunteers Signed Up" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="capacity" fill="#E2E8F0" name="Total Capacity" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Quick Management Shortcuts */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <h3 className="text-base font-bold text-slate-900">Coordinator Shortcuts</h3>
            <p className="text-xs text-slate-500">Fast access to volunteer operations</p>
          </div>

          <div className="space-y-2.5">
            <Link
              href="/dashboard/ngo/events/new"
              className="p-3 bg-slate-50 hover:bg-emerald-50/60 rounded-xl border border-slate-200 flex items-center justify-between transition-colors group"
            >
              <div className="flex items-center gap-3">
                <PlusCircle className="w-5 h-5 text-primary" />
                <div>
                  <div className="text-xs font-bold text-slate-800 group-hover:text-primary">
                    Publish Opportunity
                  </div>
                  <div className="text-[10px] text-slate-400">Recruit volunteers for events</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-primary" />
            </Link>

            <Link
              href="/dashboard/ngo/applications"
              className="p-3 bg-slate-50 hover:bg-emerald-50/60 rounded-xl border border-slate-200 flex items-center justify-between transition-colors group"
            >
              <div className="flex items-center gap-3">
                <Users className="w-5 h-5 text-primary" />
                <div>
                  <div className="text-xs font-bold text-slate-800 group-hover:text-primary">
                    Review Applications
                  </div>
                  <div className="text-[10px] text-slate-400">{pendingApps.length} pending review</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-primary" />
            </Link>

            <Link
              href="/dashboard/ngo/attendance"
              className="p-3 bg-slate-50 hover:bg-emerald-50/60 rounded-xl border border-slate-200 flex items-center justify-between transition-colors group"
            >
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-accent" />
                <div>
                  <div className="text-xs font-bold text-slate-800 group-hover:text-primary">
                    Verify Attendance & Hours
                  </div>
                  <div className="text-[10px] text-slate-400">Finalize hours before certificates</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-primary" />
            </Link>

            <Link
              href="/dashboard/ngo/certificates"
              className="p-3 bg-slate-50 hover:bg-emerald-50/60 rounded-xl border border-slate-200 flex items-center justify-between transition-colors group"
            >
              <div className="flex items-center gap-3">
                <Award className="w-5 h-5 text-purple-600" />
                <div>
                  <div className="text-xs font-bold text-slate-800 group-hover:text-primary">
                    Issue PDF Certificates
                  </div>
                  <div className="text-[10px] text-slate-400">Generate credentials for graduates</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-primary" />
            </Link>
          </div>

          <Link
            href="/dashboard/ngo/profile"
            className="text-center text-xs font-semibold text-primary hover:underline"
          >
            Edit NGO Public Profile →
          </Link>
        </div>
      </div>

      {/* Pending Applications Review Queue */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Pending Volunteer Applications ({pendingApps.length})
            </h3>
            <p className="text-xs text-slate-500">
              Review volunteer candidate motivations and confirm their seats
            </p>
          </div>
          <Link
            href="/dashboard/ngo/applications"
            className="text-xs font-semibold text-primary hover:underline"
          >
            View All Applications →
          </Link>
        </div>

        {pendingApps.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            No pending volunteer applications awaiting review right now.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-6">Volunteer Name</th>
                  <th className="py-3 px-6">Applied For</th>
                  <th className="py-3 px-6">Skills / Experience</th>
                  <th className="py-3 px-6">Motivation Statement</th>
                  <th className="py-3 px-6 text-right">Review Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingApps.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-bold text-slate-900">{app.volunteerName}</div>
                      <div className="text-[11px] text-slate-400">{app.volunteerEmail}</div>
                    </td>
                    <td className="py-4 px-6 text-slate-700 font-medium">{app.eventTitle}</td>
                    <td className="py-4 px-6">
                      <div className="flex flex-wrap gap-1">
                        {app.skills?.slice(0, 2).map((s, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-medium"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-4 px-6 max-w-xs text-slate-600 italic">
                      &ldquo;{app.motivationStatement}&rdquo;
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleApprove(app.id)}
                          className="px-3 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-sm transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => handleReject(app.id)}
                          className="px-3 py-1.5 border border-slate-200 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold transition-colors"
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
