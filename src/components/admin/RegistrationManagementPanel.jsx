"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  useRealtimeEventRegistrations,
  useRealtimeCampaigns,
} from "@/hooks/useRealtime";
import { firestoreEventRegistrations } from "@/lib/firestoreService";
import {
  Search,
  Check,
  X,
  Loader2,
  Users,
  CheckCircle2,
  AlertCircle,
  Phone,
  Mail,
  Calendar,
} from "lucide-react";

export default function RegistrationManagementPanel() {
  const { user } = useAuth();
  const { registrations, loading, error } = useRealtimeEventRegistrations({ all: true });
  const { events } = useRealtimeCampaigns();

  const [searchQuery, setSearchQuery] = useState("");
  const [eventFilter, setEventFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [processingId, setProcessingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  // Build unique event options combining campaigns + any eventNames in registrations
  const eventOptions = useMemo(() => {
    const map = new Map();
    events.forEach((e) => map.set(e.id, e.title));
    registrations.forEach((r) => {
      if (r.eventId && !map.has(r.eventId)) {
        map.set(r.eventId, r.eventName || r.eventId);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [events, registrations]);

  const filteredRegistrations = useMemo(() => {
    return registrations.filter((reg) => {
      const matchEvent = eventFilter === "All" || reg.eventId === eventFilter;
      const matchStatus =
        statusFilter === "All" || reg.status.toLowerCase() === statusFilter.toLowerCase();
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        q === "" ||
        (reg.volunteerName || "").toLowerCase().includes(q) ||
        (reg.email || "").toLowerCase().includes(q);
      return matchEvent && matchStatus && matchSearch;
    });
  }, [registrations, eventFilter, statusFilter, searchQuery]);

  const handleStatusUpdate = async (reg, nextStatus) => {
    setProcessingId(reg.id);
    setFeedback(null);

    const res = await firestoreEventRegistrations.updateStatus(
      reg.registrationId || reg.id,
      nextStatus,
      "",
      user?.displayName || "Admin"
    );

    setProcessingId(null);
    setFeedback({
      type: res.success ? "success" : "error",
      message: res.message,
    });
  };

  return (
    <div className="space-y-5">
      {feedback && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center justify-between gap-2 animate-in fade-in duration-150 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-[11px] font-bold underline">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-subtle grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search volunteers by name or email..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
          />
        </div>

        <div className="md:col-span-4">
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            aria-label="Filter by event"
            className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-primary"
          >
            <option value="All">All Events ({eventOptions.length})</option>
            {eventOptions.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-primary"
          >
            <option value="All">All Statuses ({registrations.length})</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Registrations Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Event Registrations ({filteredRegistrations.length})
            </h3>
            <p className="text-xs text-slate-500">
              Review registered volunteers and verify event participation in Cloud Firestore
            </p>
          </div>
        </div>

        {loading ? (
          <div className="p-14 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span>Loading registrations from Firestore...</span>
          </div>
        ) : filteredRegistrations.length === 0 ? (
          <div className="p-14 text-center text-slate-400 text-xs space-y-2">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <h4 className="text-sm font-bold text-slate-700">No registrations found</h4>
            <p>Adjust your search/filters or wait for volunteers to register for events.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-5">Volunteer</th>
                  <th className="py-3 px-5">Contact Info</th>
                  <th className="py-3 px-5">Event Name</th>
                  <th className="py-3 px-5">Registration Date</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRegistrations.map((reg) => {
                  const isBusy = processingId === reg.id;
                  return (
                    <tr key={reg.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-5">
                        <div className="font-bold text-slate-900">{reg.volunteerName}</div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {reg.registrationId}
                        </div>
                      </td>
                      <td className="py-4 px-5 space-y-0.5">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{reg.email}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                          <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{reg.phone || "Not provided"}</span>
                        </div>
                      </td>
                      <td className="py-4 px-5 font-semibold text-slate-800 max-w-xs">
                        {reg.eventName}
                      </td>
                      <td className="py-4 px-5 text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {reg.registrationDate
                            ? new Date(reg.registrationDate).toLocaleDateString()
                            : "—"}
                        </span>
                      </td>
                      <td className="py-4 px-5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            reg.status === "Approved"
                              ? "bg-emerald-100 text-emerald-800"
                              : reg.status === "Rejected"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {reg.status}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {reg.status !== "Approved" && (
                            <button
                              onClick={() => handleStatusUpdate(reg, "Approved")}
                              disabled={isBusy}
                              className="px-3 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1 shadow-sm disabled:opacity-50 transition-colors"
                            >
                              {isBusy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                              Approve
                            </button>
                          )}
                          {reg.status !== "Rejected" && (
                            <button
                              onClick={() => handleStatusUpdate(reg, "Rejected")}
                              disabled={isBusy}
                              className="px-2.5 py-1.5 border border-slate-200 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50 transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                              Reject
                            </button>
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
      </div>
    </div>
  );
}
