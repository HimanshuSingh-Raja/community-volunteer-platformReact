"use client";

import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { store } from "@/lib/store";
import { useRealtimeApplications, useRealtimeCampaigns } from "@/hooks/useRealtime";
import { Application, VolunteerEvent } from "@/types";
import {
  Users,
  Search,
  CheckCircle,
  XCircle,
  Clock,
  Check,
  Calendar,
  AlertCircle,
} from "lucide-react";

export default function NgoApplicationsPage() {
  const { ngo } = useAuth();
  const currentNgoId = ngo ? ngo.id : "ngo-1";

  const { applications } = useRealtimeApplications({ ngoId: currentNgoId });
  const { events } = useRealtimeCampaigns(currentNgoId);

  const [selectedEventId, setSelectedEventId] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [remarksModalApp, setRemarksModalApp] = useState<{ id: string; action: "approved" | "rejected" } | null>(null);
  const [remarksText, setRemarksText] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const openActionModal = (appId: string, action: "approved" | "rejected") => {
    setRemarksModalApp({ id: appId, action });
    setRemarksText(
      action === "approved"
        ? "Application approved! Looking forward to your participation."
        : "Thank you for applying. At this time our seats have been allocated."
    );
  };

  const handleConfirmAction = () => {
    if (!remarksModalApp) return;

    store.updateApplicationStatus(remarksModalApp.id, remarksModalApp.action, remarksText);
    setToastMessage(
      `Application has been successfully ${remarksModalApp.action}!`
    );
    setTimeout(() => setToastMessage(null), 3000);
    setRemarksModalApp(null);
  };

  const filtered = applications.filter((app) => {
    const matchEvent = selectedEventId === "All" || app.eventId === selectedEventId;
    const matchStatus = statusFilter === "All" || app.status === statusFilter;
    const matchSearch =
      searchTerm === "" ||
      app.volunteerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.volunteerEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.eventTitle.toLowerCase().includes(searchTerm.toLowerCase());

    return matchEvent && matchStatus && matchSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Volunteer Application Management
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Review submissions, verify candidate suitability, and approve volunteer registrations.
        </p>
      </div>

      {toastMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2 animate-in fade-in duration-150">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-subtle grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
        <div className="sm:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search candidate name, email, or event..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
          />
        </div>

        <div className="sm:col-span-4">
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-primary"
          >
            <option value="All">All Events ({events.length})</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-primary"
          >
            <option value="All">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Applications Table */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-16 text-center border border-slate-200 text-slate-400 text-xs space-y-2">
          <Users className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No applications found</h3>
          <p>Try switching filters or search terms.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-6">Volunteer Profile</th>
                  <th className="py-3 px-6">Target Event</th>
                  <th className="py-3 px-6">Candidate Motivation</th>
                  <th className="py-3 px-6">Applied Date</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-bold text-slate-900">{app.volunteerName}</div>
                      <div className="text-[11px] text-slate-400">{app.volunteerEmail}</div>
                      {app.volunteerPhone && (
                        <div className="text-[11px] text-slate-500">{app.volunteerPhone}</div>
                      )}
                      <div className="flex flex-wrap gap-1 mt-1">
                        {app.skills?.slice(0, 2).map((s, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="font-semibold text-slate-800">{app.eventTitle}</div>
                      <div className="text-[11px] text-slate-400">{app.eventDate}</div>
                    </td>
                    <td className="py-4 px-6 max-w-xs text-slate-600 leading-relaxed">
                      &ldquo;{app.motivationStatement}&rdquo;
                      {app.reviewRemarks && (
                        <div className="text-[11px] text-slate-400 mt-1 font-medium italic">
                          NGO Note: {app.reviewRemarks}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-6 text-slate-500">
                      {new Date(app.appliedAt).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          app.status === "completed"
                            ? "bg-purple-100 text-purple-800"
                            : app.status === "approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : app.status === "pending"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {app.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      {app.status === "pending" ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openActionModal(app.id, "approved")}
                            className="px-3 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => openActionModal(app.id, "rejected")}
                            className="px-2.5 py-1.5 border border-slate-200 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold transition-colors"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-medium">
                          Reviewed
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Review Remarks Modal */}
      {remarksModalApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <h3 className="text-base font-bold text-slate-900 capitalize">
              Confirm {remarksModalApp.action} Application
            </h3>
            <p className="text-xs text-slate-600">
              Provide optional feedback or onboarding instructions to the volunteer applicant:
            </p>
            <textarea
              rows={3}
              value={remarksText}
              onChange={(e) => setRemarksText(e.target.value)}
              className="w-full text-xs p-3 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setRemarksModalApp(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAction}
                className={`px-4 py-2 text-xs font-semibold text-white rounded-lg shadow-sm ${
                  remarksModalApp.action === "approved"
                    ? "bg-primary hover:bg-primary-dark"
                    : "bg-rose-600 hover:bg-rose-700"
                }`}
              >
                Confirm {remarksModalApp.action}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
