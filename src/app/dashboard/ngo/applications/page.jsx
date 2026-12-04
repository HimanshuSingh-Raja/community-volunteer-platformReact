"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRealtimeEventRegistrations, useRealtimeCampaigns } from "@/hooks/useRealtime";
import { firestoreEventRegistrations, firestoreAuditLogs } from "@/lib/firestoreService";
import Pagination from "@/components/common/Pagination";
import {
  Users,
  Search,
  CheckCircle,
  AlertCircle,
  Eye,
  X,
  Mail,
  Phone,
  MapPin,
  Check,
  CheckCheck,
} from "lucide-react";

const PAGE_SIZE = 10;

export default function NgoApplicationsPage() {
  const { user, ngo } = useAuth();
  const currentNgoId = ngo?.id || user?.ngoId;
  const isNgoVerified = ngo?.status === "verified" || ngo?.status === "active";

  const { registrations, loading } = useRealtimeEventRegistrations({ ngoId: currentNgoId });
  const { events } = useRealtimeCampaigns(currentNgoId);

  const [selectedEventId, setSelectedEventId] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);

  const [actionModal, setActionModal] = useState(null);
  const [remarksText, setRemarksText] = useState("");
  const [profileModalReg, setProfileModalReg] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const openActionModal = (reg, targetStatus) => {
    if (!isNgoVerified) {
      showToast("error", "Your NGO must be verified by an Administrator before managing applications.");
      return;
    }
    setActionModal({ reg, targetStatus });
    setRemarksText(
      targetStatus === "Approved"
        ? "Application accepted! Please review the event schedule and check in on arrival."
        : targetStatus === "Completed"
        ? "Thank you for completing your volunteering commitment!"
        : "Thank you for your interest. At this time seats have been allocated."
    );
  };

  const handleConfirmAction = async () => {
    if (!actionModal) return;
    const { reg, targetStatus } = actionModal;
    const res = await firestoreEventRegistrations.updateStatus(
      reg.registrationId || reg.id,
      targetStatus,
      remarksText.trim(),
      ngo?.name || user?.displayName || "NGO Coordinator"
    );

    if (res.success) {
      await firestoreAuditLogs.log({
        actorId: user?.uid,
        actorName: ngo?.name || user?.displayName,
        actorRole: "ngo",
        action: `NGO_APPLICATION_${targetStatus.toUpperCase()}`,
        targetType: "eventRegistration",
        targetId: reg.id,
        targetName: `${reg.volunteerName} - ${reg.eventName}`,
        details: remarksText.trim(),
      });
      showToast("success", `Application for ${reg.volunteerName} updated to ${targetStatus}.`);
    } else {
      showToast("error", res.message);
    }
    setActionModal(null);
  };

  const filtered = useMemo(() => {
    return registrations.filter((reg) => {
      const matchEvent = selectedEventId === "All" || reg.eventId === selectedEventId;
      const matchStatus =
        statusFilter === "All" || reg.status.toLowerCase() === statusFilter.toLowerCase();
      const q = searchTerm.trim().toLowerCase();
      const matchSearch =
        q === "" ||
        (reg.volunteerName || "").toLowerCase().includes(q) ||
        (reg.email || "").toLowerCase().includes(q) ||
        (reg.eventName || "").toLowerCase().includes(q);
      return matchEvent && matchStatus && matchSearch;
    });
  }, [registrations, selectedEventId, statusFilter, searchTerm]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Volunteer Application Management
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Review volunteers registered for your events, inspect profiles, accept or reject applications, and mark completions.
        </p>
      </div>

      {toast && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center gap-2 ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-subtle grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
        <div className="sm:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Search volunteer name, email, or event..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
          />
        </div>

        <div className="sm:col-span-4">
          <select
            value={selectedEventId}
            onChange={(e) => {
              setSelectedEventId(e.target.value);
              setPage(1);
            }}
            className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
          >
            <option value="All">All My Events ({events.length})</option>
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
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
          >
            <option value="All">All Statuses ({registrations.length})</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Accepted</option>
            <option value="Completed">Completed</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading applications...</div>
        ) : filtered.length === 0 ? (
          <div className="p-16 text-center text-slate-400 text-xs space-y-2">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No volunteer applications found</h3>
            <p>Registrations for your NGO&apos;s events will appear here automatically.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-5">Volunteer Details</th>
                  <th className="py-3 px-5">Registered Event</th>
                  <th className="py-3 px-5">Registration Date</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-50/60">
                    <td className="py-4 px-5">
                      <div className="font-bold text-slate-900">{reg.volunteerName}</div>
                      <div className="text-[11px] text-slate-500">{reg.email}</div>
                      {reg.phone && <div className="text-[11px] text-slate-400">{reg.phone}</div>}
                    </td>
                    <td className="py-4 px-5">
                      <div className="font-semibold text-slate-800">{reg.eventName}</div>
                      {reg.skills?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {reg.skills.slice(0, 3).map((s, i) => (
                            <span key={i} className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                              {s}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-5 text-slate-500">
                      {reg.registrationDate ? new Date(reg.registrationDate).toLocaleDateString() : "—"}
                    </td>
                    <td className="py-4 px-5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          reg.status === "Completed"
                            ? "bg-purple-100 text-purple-800"
                            : reg.status === "Approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : reg.status === "Pending"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {reg.status === "Approved" ? "Accepted" : reg.status}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        <button
                          onClick={() => setProfileModalReg(reg)}
                          className="p-1.5 border border-slate-200 text-slate-600 hover:text-primary rounded-lg"
                          title="View Volunteer Profile & Motivation"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {reg.status !== "Approved" && reg.status !== "Completed" && (
                          <button
                            onClick={() => openActionModal(reg, "Approved")}
                            className="px-2.5 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" /> Accept
                          </button>
                        )}
                        {reg.status !== "Rejected" && reg.status !== "Completed" && (
                          <button
                            onClick={() => openActionModal(reg, "Rejected")}
                            className="px-2.5 py-1.5 border border-slate-200 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold"
                          >
                            Reject
                          </button>
                        )}
                        {reg.status === "Approved" && (
                          <button
                            onClick={() => openActionModal(reg, "Completed")}
                            className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <CheckCheck className="w-3.5 h-3.5" /> Mark Completed
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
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

      {/* Action Confirmation Modal */}
      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              {actionModal.targetStatus === "Approved"
                ? "Accept Volunteer Application"
                : actionModal.targetStatus === "Completed"
                ? "Mark Participation as Completed"
                : "Reject Application"}
            </h3>
            <p className="text-xs text-slate-600">
              Applicant: <strong>{actionModal.reg.volunteerName}</strong> for{" "}
              <strong>{actionModal.reg.eventName}</strong>
            </p>
            <textarea
              rows={3}
              value={remarksText}
              onChange={(e) => setRemarksText(e.target.value)}
              placeholder="Optional note for the volunteer..."
              className="w-full text-xs p-3 border border-slate-200 rounded-xl"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setActionModal(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAction}
                className={`px-4 py-2 text-xs font-semibold text-white rounded-lg ${
                  actionModal.targetStatus === "Rejected"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-primary hover:bg-primary-dark"
                }`}
              >
                Confirm {actionModal.targetStatus === "Approved" ? "Accept" : actionModal.targetStatus}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Volunteer Profile Details Modal */}
      {profileModalReg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">{profileModalReg.volunteerName}</h3>
                <p className="text-xs text-slate-500">Registered for {profileModalReg.eventName}</p>
              </div>
              <button onClick={() => setProfileModalReg(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-700">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-primary" /> {profileModalReg.email}
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-primary" /> {profileModalReg.phone || "Not provided"}
              </div>
              {profileModalReg.volunteerLocation && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" /> {profileModalReg.volunteerLocation}
                </div>
              )}
            </div>

            {profileModalReg.volunteerBio && (
              <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-600">
                <strong className="block text-slate-800 mb-1">Bio</strong>
                {profileModalReg.volunteerBio}
              </div>
            )}

            <div className="p-3 bg-indigo-50/70 rounded-xl text-xs text-indigo-950">
              <strong className="block mb-1">Motivation Statement</strong>
              &ldquo;{profileModalReg.motivationStatement || "No statement provided."}&rdquo;
            </div>

            {profileModalReg.skills?.length > 0 && (
              <div>
                <strong className="block text-xs text-slate-700 mb-1.5">Skills</strong>
                <div className="flex flex-wrap gap-1.5">
                  {profileModalReg.skills.map((s, idx) => (
                    <span key={idx} className="text-[11px] bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
