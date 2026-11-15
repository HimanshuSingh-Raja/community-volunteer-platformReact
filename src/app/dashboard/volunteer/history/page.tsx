"use client";

import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRealtimeVolunteerHours, useRealtimeApplications } from "@/hooks/useRealtime";
import { Application, VolunteerHours } from "@/types";
import Link from "next/link";
import { Clock, Calendar, CheckCircle, Search, Award } from "lucide-react";

export default function VolunteerHistoryPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"hours" | "applications">("hours");
  const { hoursList, totalVerifiedHours } = useRealtimeVolunteerHours(user?.uid);
  const { applications } = useRealtimeApplications({ volunteerId: user?.uid });
  const [searchTerm, setSearchTerm] = useState("");

  const filteredHours = hoursList.filter(
    (h) =>
      h.eventTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      h.ngoName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      h.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredApps = applications.filter(
    (a) =>
      a.eventTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.ngoName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Hours & Participation Tracker
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Complete verifiable log of every service hour approved by partner NGOs.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white px-4 py-2.5 rounded-2xl border border-slate-200 shadow-subtle">
          <Clock className="w-5 h-5 text-accent" />
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Accumulated Total</span>
            <span className="text-sm font-bold text-slate-900">{totalVerifiedHours} Verified Hours</span>
          </div>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1 border border-slate-200 w-fit">
          <button
            onClick={() => setActiveTab("hours")}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "hours" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Verified Hours Log ({hoursList.length})
          </button>
          <button
            onClick={() => setActiveTab("applications")}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "applications" ? "bg-white text-primary shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Application History ({applications.length})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter records..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
          />
        </div>
      </div>

      {/* Content Table */}
      {activeTab === "hours" ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
          {filteredHours.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              No verified hours recorded matching your query.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-6">Event / Activity</th>
                    <th className="py-3 px-6">Organization</th>
                    <th className="py-3 px-6">Category</th>
                    <th className="py-3 px-6">Date of Service</th>
                    <th className="py-3 px-6">Hours</th>
                    <th className="py-3 px-6 text-right">Verification Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredHours.map((record) => (
                    <tr key={record.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6 font-semibold text-slate-900">
                        {record.eventTitle}
                      </td>
                      <td className="py-4 px-6 text-slate-600">{record.ngoName}</td>
                      <td className="py-4 px-6">
                        <span className="text-[11px] bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded font-medium">
                          {record.category}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-slate-600">{record.date}</td>
                      <td className="py-4 px-6 font-bold text-primary">
                        +{record.hours} Hours
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                          Verified by {record.verifiedBy}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
          {filteredApps.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              No applications recorded.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-6">Opportunity</th>
                    <th className="py-3 px-6">Organization</th>
                    <th className="py-3 px-6">Date</th>
                    <th className="py-3 px-6">Applied On</th>
                    <th className="py-3 px-6">Status</th>
                    <th className="py-3 px-6 text-right">Certificate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredApps.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6 font-semibold text-slate-900">
                        {app.eventTitle}
                      </td>
                      <td className="py-4 px-6 text-slate-600">{app.ngoName}</td>
                      <td className="py-4 px-6 text-slate-600">{app.eventDate}</td>
                      <td className="py-4 px-6 text-slate-500">
                        {new Date(app.appliedAt).toLocaleDateString()}
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            app.status === "completed"
                              ? "bg-emerald-100 text-emerald-800"
                              : app.status === "approved"
                              ? "bg-blue-100 text-blue-800"
                              : app.status === "pending"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {app.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        {app.certificateIssued ? (
                          <Link
                            href="/dashboard/volunteer/certificates"
                            className="inline-flex items-center gap-1 text-[11px] text-primary font-bold hover:underline"
                          >
                            <Award className="w-3.5 h-3.5 text-accent" />
                            View Certificate
                          </Link>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            {app.status === "completed" ? "Pending Issuance" : "Not yet eligible"}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
