"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { store } from "@/lib/store";
import { Application, VolunteerHours, Certificate } from "@/types";
import Link from "next/link";
import {
  Clock,
  Calendar,
  Award,
  CheckCircle,
  ArrowRight,
  Sparkles,
  Download,
  AlertCircle,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from "recharts";
import { generateCertificatePDF } from "@/lib/pdfGenerator";
import {
  useRealtimeApplications,
  useRealtimeVolunteerHours,
  useRealtimeCertificates,
} from "@/hooks/useRealtime";

export default function VolunteerDashboardOverview() {
  const { user } = useAuth();
  const { applications } = useRealtimeApplications({ volunteerId: user?.uid });
  const { hoursList, totalVerifiedHours, monthlyData } = useRealtimeVolunteerHours(user?.uid);
  const { certificates } = useRealtimeCertificates(user?.uid);

  if (!user) return null;

  const completedCount = applications.filter((a) => a.status === "completed").length;
  const pendingCount = applications.filter((a) => a.status === "pending").length;
  const upcomingRegistered = applications.filter(
    (a) => a.status === "approved" || a.status === "pending"
  );

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-primary to-emerald-800 rounded-3xl p-6 sm:p-8 text-white shadow-elevated flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-200 text-xs font-semibold backdrop-blur">
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            Verified Volunteer Profile
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user.displayName}!
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100 max-w-xl">
            You have contributed <strong className="text-white">{totalVerifiedHours} verified hours</strong> across community causes. Every hour makes an enduring social impact.
          </p>
        </div>

        <Link
          href="/opportunities"
          className="px-5 py-3 bg-accent hover:bg-accent-hover text-white rounded-xl text-xs font-bold shadow-md flex items-center justify-center gap-1.5 shrink-0 transition-all"
        >
          Explore New Events <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Verified Hours */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Verified Hours
            </span>
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-accent flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-extrabold text-slate-900">{totalVerifiedHours}</span>
            <span className="text-xs text-slate-500 ml-1.5">Hours logged</span>
          </div>
          <div className="mt-2 text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded w-fit">
            100% NGO Verified
          </div>
        </div>

        {/* Registered Activities */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Applications
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-primary flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-extrabold text-slate-900">{applications.length}</span>
            <span className="text-xs text-slate-500 ml-1.5">Total applied</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            {pendingCount} pending review
          </div>
        </div>

        {/* Completed Activities */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Completed
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-extrabold text-slate-900">{completedCount}</span>
            <span className="text-xs text-slate-500 ml-1.5">Initiatives</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            With verified attendance
          </div>
        </div>

        {/* Certificates Earned */}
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
            <span className="text-xs text-slate-500 ml-1.5">Earned</span>
          </div>
          <Link
            href="/dashboard/volunteer/certificates"
            className="mt-2 text-[11px] text-primary font-semibold hover:underline"
          >
            View credentials →
          </Link>
        </div>
      </div>

      {/* Progress Chart & Recent Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Hours Analytics Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Volunteering Hours Progress</h3>
              <p className="text-xs text-slate-500">Monthly breakdown of verified contributions</p>
            </div>
            <span className="text-xs font-bold text-primary bg-emerald-50 px-2.5 py-1 rounded-lg">
              Total: {totalVerifiedHours} hrs
            </span>
          </div>

          <div className="h-64 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
                <Tooltip
                  cursor={{ fill: "#f8fafc" }}
                  contentStyle={{
                    backgroundColor: "#0F5132",
                    color: "#fff",
                    borderRadius: "8px",
                    fontSize: "12px",
                    border: "none",
                  }}
                  itemStyle={{ color: "#fff" }}
                  formatter={(value) => [`${value} Verified Hours`, "Hours"]}
                />
                <Bar dataKey="hours" radius={[6, 6, 0, 0]}>
                  {monthlyData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={index === monthlyData.length - 1 ? "#0F5132" : "#16a34a"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Latest Earned Certificate Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Latest Credential</h3>
              <Award className="w-5 h-5 text-accent" />
            </div>
            <p className="text-xs text-slate-500">Official digitally verifiable credential</p>
          </div>

          {certificates.length > 0 ? (
            <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200 space-y-3">
              <span className="text-[10px] font-mono text-emerald-800 bg-white px-2 py-0.5 rounded border border-emerald-200">
                {certificates[0].id}
              </span>
              <h4 className="text-sm font-bold text-slate-900 leading-snug">
                {certificates[0].activityName}
              </h4>
              <p className="text-xs text-slate-600">
                Issued by <strong className="text-slate-800">{certificates[0].ngoName}</strong>
              </p>
              <div className="text-xs text-primary font-bold">
                {certificates[0].totalVerifiedHours} Hours Verified
              </div>

              <button
                onClick={() => generateCertificatePDF(certificates[0])}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-semibold transition-colors"
              >
                <Download className="w-3.5 h-3.5" /> Download PDF
              </button>
            </div>
          ) : (
            <div className="text-center py-8 text-xs text-slate-400">
              No certificates earned yet. Complete activities to earn your first!
            </div>
          )}

          <Link
            href="/dashboard/volunteer/certificates"
            className="text-center text-xs font-semibold text-primary hover:underline"
          >
            View all {certificates.length} certificates →
          </Link>
        </div>
      </div>

      {/* Upcoming / Active Applications Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">My Registered Opportunities</h3>
            <p className="text-xs text-slate-500">Status of your pending and approved event signups</p>
          </div>
          <Link
            href="/dashboard/volunteer/history"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Full Participation History →
          </Link>
        </div>

        {upcomingRegistered.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs space-y-2">
            <p>You have no active or pending event registrations.</p>
            <Link
              href="/opportunities"
              className="inline-block text-primary font-semibold hover:underline"
            >
              Browse upcoming drives
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-6">Event Title</th>
                  <th className="py-3 px-6">Organization</th>
                  <th className="py-3 px-6">Event Date</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {upcomingRegistered.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6 font-semibold text-slate-900">
                      {app.eventTitle}
                    </td>
                    <td className="py-4 px-6 text-slate-600">{app.ngoName}</td>
                    <td className="py-4 px-6 text-slate-600 font-medium">{app.eventDate}</td>
                    <td className="py-4 px-6">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          app.status === "approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : app.status === "pending"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {app.status === "approved"
                          ? "Application Approved"
                          : "Under Review"}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <Link
                        href={`/opportunities/${app.eventId}`}
                        className="text-primary hover:underline font-semibold"
                      >
                        View Event →
                      </Link>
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
