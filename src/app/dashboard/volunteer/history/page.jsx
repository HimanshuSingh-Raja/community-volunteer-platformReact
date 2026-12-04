"use client";

import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  useRealtimeVolunteerHours,
  useRealtimeAttendance,
  useRealtimeEventRegistrations,
} from "@/hooks/useRealtime";
import { Clock, CheckCircle, Search, CalendarCheck2, ClipboardList, Lock } from "lucide-react";

export default function VolunteerHistoryPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("hours");
  const { hoursList, totalVerifiedHours } = useRealtimeVolunteerHours(user?.uid);
  const { attendance } = useRealtimeAttendance(undefined, user?.uid);
  const { registrations } = useRealtimeEventRegistrations({ volunteerId: user?.uid });
  const [searchTerm, setSearchTerm] = useState("");

  const q = searchTerm.trim().toLowerCase();

  const filteredHours = hoursList.filter(
    (h) =>
      (h.eventTitle || "").toLowerCase().includes(q) ||
      (h.ngoName || "").toLowerCase().includes(q) ||
      (h.category || "").toLowerCase().includes(q)
  );

  const filteredAttendance = attendance.filter(
    (a) =>
      (a.eventTitle || "").toLowerCase().includes(q) ||
      (a.ngoName || "").toLowerCase().includes(q)
  );

  const filteredRegs = registrations.filter(
    (r) =>
      (r.eventName || "").toLowerCase().includes(q) ||
      (r.ngoName || "").toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Volunteering Hours &amp; Attendance History
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Read-only verified ledger of your completed service hours, attendance check-ins, and event registrations.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white px-4 py-2.5 rounded-2xl border border-slate-200 shadow-subtle">
          <Clock className="w-5 h-5 text-accent" />
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">
              Completed Volunteering Hours
            </span>
            <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              {totalVerifiedHours} Verified Hours <Lock className="w-3 h-3 text-slate-400" />
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="bg-slate-100 p-1 rounded-xl flex flex-wrap items-center gap-1 border border-slate-200 w-fit">
          <button
            onClick={() => setActiveTab("hours")}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "hours" ? "bg-white text-primary shadow-sm" : "text-slate-600"
            }`}
          >
            Completed Hours ({hoursList.length})
          </button>
          <button
            onClick={() => setActiveTab("attendance")}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "attendance" ? "bg-white text-primary shadow-sm" : "text-slate-600"
            }`}
          >
            Attendance History ({attendance.length})
          </button>
          <button
            onClick={() => setActiveTab("registrations")}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "registrations" ? "bg-white text-primary shadow-sm" : "text-slate-600"
            }`}
          >
            My Registrations ({registrations.length})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter records..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
          />
        </div>
      </div>

      {activeTab === "hours" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
          {filteredHours.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              No verified volunteering hours recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-6">Event</th>
                    <th className="py-3 px-6">NGO</th>
                    <th className="py-3 px-6">Date</th>
                    <th className="py-3 px-6">Hours</th>
                    <th className="py-3 px-6 text-right">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredHours.map((record) => (
                    <tr key={record.id} className="hover:bg-slate-50/60">
                      <td className="py-4 px-6 font-semibold text-slate-900">{record.eventTitle}</td>
                      <td className="py-4 px-6 text-slate-600">{record.ngoName}</td>
                      <td className="py-4 px-6 text-slate-600">{record.date}</td>
                      <td className="py-4 px-6 font-bold text-primary">+{record.hours} Hours</td>
                      <td className="py-4 px-6 text-right">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-800 bg-indigo-100 px-2.5 py-1 rounded-full">
                          <CheckCircle className="w-3.5 h-3.5 text-indigo-600" />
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
      )}

      {activeTab === "attendance" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
          {filteredAttendance.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs space-y-2">
              <CalendarCheck2 className="w-8 h-8 text-slate-300 mx-auto" />
              <p>No attendance records yet. Attendance slots are created once an NGO accepts your application.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-6">Event</th>
                    <th className="py-3 px-6">Check-In / Out</th>
                    <th className="py-3 px-6">Verified Hours</th>
                    <th className="py-3 px-6">Notes</th>
                    <th className="py-3 px-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAttendance.map((att) => (
                    <tr key={att.id} className="hover:bg-slate-50/60">
                      <td className="py-4 px-6 font-semibold text-slate-900">{att.eventTitle}</td>
                      <td className="py-4 px-6 text-slate-600">
                        {att.checkInTime || "—"} → {att.checkOutTime || "—"}
                      </td>
                      <td className="py-4 px-6 font-bold text-primary">
                        {att.verifiedHours || 0} hrs
                      </td>
                      <td className="py-4 px-6 text-slate-500">{att.notes || "—"}</td>
                      <td className="py-4 px-6 text-right">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            att.verifiedByNgo
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {att.verifiedByNgo ? "Verified" : att.status || "Pending"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "registrations" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
          {filteredRegs.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs space-y-2">
              <ClipboardList className="w-8 h-8 text-slate-300 mx-auto" />
              <p>No event registrations found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-6">Event</th>
                    <th className="py-3 px-6">Organization</th>
                    <th className="py-3 px-6">Registered Date</th>
                    <th className="py-3 px-6 text-right">Application Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRegs.map((reg) => (
                    <tr key={reg.id} className="hover:bg-slate-50/60">
                      <td className="py-4 px-6 font-semibold text-slate-900">{reg.eventName}</td>
                      <td className="py-4 px-6 text-slate-600">{reg.ngoName || "—"}</td>
                      <td className="py-4 px-6 text-slate-500">
                        {reg.registrationDate ? new Date(reg.registrationDate).toLocaleDateString() : "—"}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            reg.status === "Completed"
                              ? "bg-purple-100 text-purple-800"
                              : reg.status === "Approved"
                              ? "bg-emerald-100 text-emerald-800"
                              : reg.status === "Rejected"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {reg.status === "Approved" ? "Accepted" : reg.status}
                        </span>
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
