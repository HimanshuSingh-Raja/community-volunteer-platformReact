"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { store } from "@/lib/store";
import { useRealtimeAttendance, useRealtimeCampaigns } from "@/hooks/useRealtime";
import { AttendanceRecord, VolunteerEvent } from "@/types";
import {
  CheckCircle,
  Clock,
  Search,
  Check,
  Calendar,
  AlertCircle,
  UserCheck,
  FileCheck2,
} from "lucide-react";

export default function NgoAttendancePage() {
  const { ngo } = useAuth();
  const currentNgoId = ngo ? ngo.id : "ngo-1";

  const { attendance } = useRealtimeAttendance(currentNgoId);
  const { events } = useRealtimeCampaigns(currentNgoId);

  const [selectedEventId, setSelectedEventId] = useState("All");
  const [hoursInputs, setHoursInputs] = useState<Record<string, number>>({});
  const [notesInputs, setNotesInputs] = useState<Record<string, string>>({});
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    // Pre-fill hours and notes inputs from attendance
    const initialHours: Record<string, number> = {};
    const initialNotes: Record<string, string> = {};
    attendance.forEach((a) => {
      initialHours[a.id] = a.verifiedHours > 0 ? a.verifiedHours : a.scheduledHours;
      if (a.notes) initialNotes[a.id] = a.notes;
    });
    setHoursInputs(initialHours);
    setNotesInputs(initialNotes);
  }, [attendance]);

  const handleVerify = (record: AttendanceRecord) => {
    const hours = hoursInputs[record.id] !== undefined ? hoursInputs[record.id] : record.scheduledHours;
    const notes = notesInputs[record.id] || "Volunteer participated actively.";

    store.verifyAttendance(record.id, Number(hours), notes);
    setSuccessMsg(`Verified ${hours} service hours for ${record.volunteerName}!`);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const filtered = attendance.filter((a) => {
    return selectedEventId === "All" || a.eventId === selectedEventId;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Attendance Verification & Hours Tracking
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Record attendance and certify hours for registered volunteers. Only verified hours count toward certificates.
        </p>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2 animate-in fade-in duration-150">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Filter by Event */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-subtle flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">
            Select Initiative:
          </span>
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="w-full sm:w-80 py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-primary"
          >
            <option value="All">All Events ({events.length})</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-500">
          Showing <strong>{filtered.length}</strong> attendance records
        </div>
      </div>

      {/* Attendance Table */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-16 text-center border border-slate-200 text-slate-400 text-xs space-y-2">
          <UserCheck className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No attendance logs found</h3>
          <p className="max-w-md mx-auto">
            Once you approve volunteer applications for your events, their attendance slots will appear here for verification.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-6">Volunteer</th>
                  <th className="py-3 px-6">Activity</th>
                  <th className="py-3 px-6">Scheduled</th>
                  <th className="py-3 px-6">Verified Hours</th>
                  <th className="py-3 px-6">Notes / Feedback</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((record) => {
                  const isVerified = record.verifiedByNgo;
                  return (
                    <tr
                      key={record.id}
                      className={`hover:bg-slate-50/60 transition-colors ${
                        isVerified ? "bg-emerald-50/20" : ""
                      }`}
                    >
                      <td className="py-4 px-6">
                        <div className="font-bold text-slate-900">{record.volunteerName}</div>
                        <div className="text-[11px] text-slate-400">{record.volunteerEmail}</div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="font-semibold text-slate-800">{record.eventTitle}</div>
                      </td>
                      <td className="py-4 px-6 text-slate-600 font-medium">
                        {record.scheduledHours} hrs
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            max={24}
                            value={hoursInputs[record.id] ?? record.scheduledHours}
                            onChange={(e) =>
                              setHoursInputs({
                                ...hoursInputs,
                                [record.id]: Number(e.target.value),
                              })
                            }
                            className="w-16 py-1.5 px-2 text-xs border border-slate-200 rounded-lg text-slate-800 font-bold focus:outline-none focus:border-primary text-center"
                          />
                          <span className="text-[11px] text-slate-500">hours</span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <input
                          type="text"
                          value={notesInputs[record.id] || ""}
                          onChange={(e) =>
                            setNotesInputs({
                              ...notesInputs,
                              [record.id]: e.target.value,
                            })
                          }
                          placeholder="e.g. Excellent teamwork..."
                          className="w-full text-xs py-1 px-2 border border-slate-200 rounded-lg focus:outline-none focus:border-primary"
                        />
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => handleVerify(record)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5 ml-auto ${
                            isVerified
                              ? "bg-slate-100 text-emerald-800 hover:bg-slate-200 border border-emerald-300"
                              : "bg-primary hover:bg-primary-dark text-white"
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          {isVerified ? "Update Hours" : "Verify Attendance"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
