"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  useRealtimeAttendance,
  useRealtimeCampaigns,
  useRealtimeEventRegistrations,
  useRealtimeVolunteerHours,
} from "@/hooks/useRealtime";
import { firestoreAttendance, firestoreAuditLogs } from "@/lib/firestoreService";
import Pagination from "@/components/common/Pagination";
import {
  CheckCircle,
  Check,
  UserCheck,
  Clock,
  Lock,
  History,
  X,
  AlertCircle,
  Search,
} from "lucide-react";

const PAGE_SIZE = 10;

function computeHoursDiff(checkIn, checkOut) {
  if (!checkIn || !checkOut) return null;
  const [inH, inM] = checkIn.split(":").map(Number);
  const [outH, outM] = checkOut.split(":").map(Number);
  if (isNaN(inH) || isNaN(inM) || isNaN(outH) || isNaN(outM)) return null;
  const diffMins = outH * 60 + outM - (inH * 60 + inM);
  if (diffMins <= 0) return null;
  return Math.round((diffMins / 60) * 10) / 10;
}

export default function NgoAttendancePage() {
  const { user, ngo } = useAuth();
  const currentNgoId = ngo?.id || user?.ngoId;
  const isNgoVerified = ngo?.status === "verified" || ngo?.status === "active";

  const { attendance } = useRealtimeAttendance(currentNgoId);
  const { events } = useRealtimeCampaigns(currentNgoId);
  const { registrations } = useRealtimeEventRegistrations({ ngoId: currentNgoId });
  const { hoursList } = useRealtimeVolunteerHours(undefined, { ngoId: currentNgoId });

  const [selectedEventId, setSelectedEventId] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [checkInInputs, setCheckInInputs] = useState({});
  const [checkOutInputs, setCheckOutInputs] = useState({});
  const [hoursInputs, setHoursInputs] = useState({});
  const [notesInputs, setNotesInputs] = useState({});
  const [historyRecord, setHistoryRecord] = useState(null);
  const [feedback, setFeedback] = useState(null);

  // Auto-ensure attendance slots exist for any Approved registrations that don't yet have one
  useEffect(() => {
    if (!isNgoVerified || !currentNgoId) return;
    const approvedRegs = registrations.filter(
      (r) => r.status === "Approved" || r.status === "Completed"
    );
    approvedRegs.forEach((reg) => {
      const exists = attendance.some(
        (a) => a.eventId === reg.eventId && a.volunteerId === reg.volunteerId
      );
      if (!exists) {
        firestoreAttendance.ensureSlot(reg);
      }
    });
  }, [registrations, attendance, isNgoVerified, currentNgoId]);

  useEffect(() => {
    const h = {};
    const n = {};
    const ci = {};
    const co = {};
    attendance.forEach((a) => {
      h[a.id] = a.verifiedHours > 0 ? a.verifiedHours : a.hoursWorked || a.scheduledHours || 4;
      n[a.id] = a.notes || "";
      ci[a.id] = a.checkInTime || "";
      co[a.id] = a.checkOutTime || "";
    });
    setHoursInputs(h);
    setNotesInputs(n);
    setCheckInInputs(ci);
    setCheckOutInputs(co);
  }, [attendance]);

  const showFeedback = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleTimeChange = (recordId, field, value) => {
    const nextIn = field === "in" ? value : checkInInputs[recordId] || "";
    const nextOut = field === "out" ? value : checkOutInputs[recordId] || "";
    if (field === "in") setCheckInInputs({ ...checkInInputs, [recordId]: value });
    if (field === "out") setCheckOutInputs({ ...checkOutInputs, [recordId]: value });

    const autoHours = computeHoursDiff(nextIn, nextOut);
    if (autoHours !== null) {
      setHoursInputs((prev) => ({ ...prev, [recordId]: autoHours }));
    }
  };

  const handleSaveTimeEntry = async (record) => {
    if (!isNgoVerified) {
      showFeedback("error", "NGO must be verified by Admin before recording attendance.");
      return;
    }
    const res = await firestoreAttendance.recordCheckInOut({
      attendanceId: record.id,
      checkInTime: checkInInputs[record.id] || "",
      checkOutTime: checkOutInputs[record.id] || "",
      hoursWorked: Number(hoursInputs[record.id]) || 0,
      serviceDate: record.serviceDate || new Date().toISOString().split("T")[0],
      notes: notesInputs[record.id] || "",
      actorName: ngo?.name || user?.displayName,
    });
    showFeedback(res.success ? "success" : "error", res.message);
  };

  const handleVerify = async (record) => {
    if (!isNgoVerified) {
      showFeedback("error", "NGO must be verified by Admin before verifying hours.");
      return;
    }
    const hours = Number(hoursInputs[record.id] ?? record.scheduledHours);
    const res = await firestoreAttendance.verifyAttendanceRecord({
      attendanceId: record.id,
      hoursWorked: hours,
      checkInTime: checkInInputs[record.id] || "",
      checkOutTime: checkOutInputs[record.id] || "",
      serviceDate: record.serviceDate || new Date().toISOString().split("T")[0],
      notes: notesInputs[record.id] || "Volunteer participated actively.",
      ngoName: ngo?.name || "Partner NGO",
      verifiedBy: user?.displayName || ngo?.name,
    });

    if (res.success) {
      await firestoreAuditLogs.log({
        actorId: user?.uid,
        actorName: ngo?.name || user?.displayName,
        actorRole: "ngo",
        action: "ATTENDANCE_VERIFIED",
        targetType: "attendance",
        targetId: record.id,
        targetName: `${record.volunteerName} - ${record.eventTitle}`,
        details: `Verified ${hours} hours`,
      });
    }
    showFeedback(res.success ? "success" : "error", res.message);
  };

  // Total completed hours per volunteer for this NGO
  const volunteerTotals = useMemo(() => {
    const map = new Map();
    hoursList
      .filter((h) => h.isVerified)
      .forEach((h) => {
        const cur = map.get(h.volunteerId) || {
          volunteerId: h.volunteerId,
          volunteerName: h.volunteerName,
          totalHours: 0,
          eventsCount: 0,
        };
        cur.totalHours += Number(h.hours) || 0;
        cur.eventsCount += 1;
        map.set(h.volunteerId, cur);
      });
    return Array.from(map.values());
  }, [hoursList]);

  const filtered = useMemo(() => {
    return attendance.filter((a) => {
      const matchEv = selectedEventId === "All" || a.eventId === selectedEventId;
      const q = search.trim().toLowerCase();
      const matchSearch =
        q === "" ||
        (a.volunteerName || "").toLowerCase().includes(q) ||
        (a.volunteerEmail || "").toLowerCase().includes(q) ||
        (a.eventTitle || "").toLowerCase().includes(q);
      return matchEv && matchSearch;
    });
  }, [attendance, selectedEventId, search]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Volunteer Time Management &amp; Attendance
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Record check-in/check-out times, adjust hours before verification, add attendance notes, and lock verified hours.
        </p>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-subtle grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search accepted volunteer or event..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
          />
        </div>
        <div className="md:col-span-5">
          <select
            value={selectedEventId}
            onChange={(e) => {
              setSelectedEventId(e.target.value);
              setPage(1);
            }}
            className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
          >
            <option value="All">All My Events ({events.length})</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2 text-right text-xs text-slate-500">
          <strong>{filtered.length}</strong> records
        </div>
      </div>

      {/* Time Entries Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-16 text-center text-slate-400 text-xs space-y-2">
            <UserCheck className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No accepted volunteers yet</h3>
            <p className="max-w-md mx-auto">
              Accept volunteer applications in the Volunteer Applications tab to initialize their time tracking slots here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Volunteer &amp; Event</th>
                  <th className="py-3 px-4">Check-In</th>
                  <th className="py-3 px-4">Check-Out</th>
                  <th className="py-3 px-4">Hours</th>
                  <th className="py-3 px-4">Notes</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((record) => {
                  const isVerified = record.verifiedByNgo === true;
                  return (
                    <tr
                      key={record.id}
                      className={`hover:bg-slate-50/60 ${isVerified ? "bg-indigo-50/20" : ""}`}
                    >
                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-900">{record.volunteerName}</div>
                        <div className="text-[11px] text-slate-500">{record.eventTitle}</div>
                        <div className="text-[10px] text-slate-400">
                          Scheduled: {record.scheduledHours} hrs
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <input
                          type="time"
                          disabled={isVerified}
                          value={checkInInputs[record.id] || ""}
                          onChange={(e) => handleTimeChange(record.id, "in", e.target.value)}
                          className="p-1.5 text-xs border border-slate-200 rounded-lg disabled:bg-slate-100"
                        />
                      </td>
                      <td className="py-4 px-4">
                        <input
                          type="time"
                          disabled={isVerified}
                          value={checkOutInputs[record.id] || ""}
                          onChange={(e) => handleTimeChange(record.id, "out", e.target.value)}
                          className="p-1.5 text-xs border border-slate-200 rounded-lg disabled:bg-slate-100"
                        />
                      </td>
                      <td className="py-4 px-4">
                        <input
                          type="number"
                          min={0}
                          max={24}
                          step={0.5}
                          disabled={isVerified}
                          value={hoursInputs[record.id] ?? record.scheduledHours}
                          onChange={(e) =>
                            setHoursInputs({ ...hoursInputs, [record.id]: Number(e.target.value) })
                          }
                          className="w-16 py-1.5 px-2 text-xs border border-slate-200 rounded-lg font-bold text-center disabled:bg-slate-100"
                        />
                      </td>
                      <td className="py-4 px-4">
                        <input
                          type="text"
                          disabled={isVerified}
                          value={notesInputs[record.id] || ""}
                          onChange={(e) =>
                            setNotesInputs({ ...notesInputs, [record.id]: e.target.value })
                          }
                          placeholder="Attendance notes..."
                          className="w-36 text-xs py-1.5 px-2 border border-slate-200 rounded-lg disabled:bg-slate-100"
                        />
                      </td>
                      <td className="py-4 px-4">
                        {isVerified ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            <Lock className="w-3 h-3" /> Verified
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 capitalize">
                            {record.status || "Pending"}
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setHistoryRecord(record)}
                            className="p-1.5 border border-slate-200 text-slate-600 hover:text-primary rounded-lg"
                            title="Time Entry History"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                          {!isVerified && (
                            <>
                              <button
                                onClick={() => handleSaveTimeEntry(record)}
                                className="px-2.5 py-1.5 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold"
                              >
                                Save Log
                              </button>
                              <button
                                onClick={() => handleVerify(record)}
                                className="px-3 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5" /> Verify
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          currentPage={page}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      {/* Per-Volunteer Total Hours Summary */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center gap-2">
          <Clock className="w-4 h-4 text-accent" />
          <h3 className="text-base font-bold text-slate-900">
            Total Verified Hours by Volunteer ({volunteerTotals.length})
          </h3>
        </div>
        {volunteerTotals.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Verify attendance records above to see cumulative volunteer hours here.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-5">
            {volunteerTotals.map((v) => (
              <div key={v.volunteerId} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between">
                <div>
                  <div className="font-bold text-xs text-slate-900">{v.volunteerName}</div>
                  <div className="text-[11px] text-slate-500">{v.eventsCount} completed events</div>
                </div>
                <div className="text-sm font-extrabold text-primary">{v.totalHours} hrs</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Time Entry History Modal */}
      {historyRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Time Entry Audit History</h3>
                <p className="text-xs text-slate-500">
                  {historyRecord.volunteerName} · {historyRecord.eventTitle}
                </p>
              </div>
              <button onClick={() => setHistoryRecord(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl text-xs max-h-80 overflow-y-auto">
              {(historyRecord.timeHistory && historyRecord.timeHistory.length > 0
                ? historyRecord.timeHistory
                : [
                    {
                      action: "Created",
                      timestamp: historyRecord.createdAt || historyRecord.updatedAt,
                      actor: "NGO System",
                      hours: historyRecord.verifiedHours || 0,
                      notes: historyRecord.notes || "Attendance slot initialized.",
                    },
                  ]
              ).map((entry, idx) => (
                <div key={idx} className="p-3 space-y-0.5">
                  <div className="flex justify-between font-bold text-slate-800">
                    <span>{entry.action}</span>
                    <span className="text-[11px] font-normal text-slate-400">
                      {entry.timestamp ? new Date(entry.timestamp).toLocaleString() : ""}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    By {entry.actor} · Hours: {entry.hours ?? 0}
                    {entry.checkInTime ? ` · In: ${entry.checkInTime}` : ""}
                    {entry.checkOutTime ? ` · Out: ${entry.checkOutTime}` : ""}
                  </div>
                  {entry.notes && <div className="text-[11px] text-slate-500 italic">{entry.notes}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
