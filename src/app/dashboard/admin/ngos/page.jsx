"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  useRealtimeNgos,
  useRealtimeCampaigns,
  useRealtimeEventRegistrations,
  useRealtimeVolunteerHours,
  useRealtimeCertificates,
} from "@/hooks/useRealtime";
import { firestoreNgos, firestoreAuditLogs } from "@/lib/firestoreService";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import Pagination from "@/components/common/Pagination";
import Link from "next/link";
import {
  ShieldCheck,
  Search,
  Check,
  ExternalLink,
  Edit,
  Ban,
  CheckCircle2,
  BarChart3,
  X,
  Building2,
} from "lucide-react";

const PAGE_SIZE = 8;

export default function AdminNgosPage() {
  const { user } = useAuth();
  const { ngos, loading } = useRealtimeNgos();
  const { events } = useRealtimeCampaigns();
  const { registrations } = useRealtimeEventRegistrations({ all: true });
  const { hoursList } = useRealtimeVolunteerHours(undefined, { all: true });
  const { certificates } = useRealtimeCertificates(undefined, undefined, true);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [toastMessage, setToastMessage] = useState(null);

  const [confirmState, setConfirmState] = useState(null);
  const [editingNgo, setEditingNgo] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [activityNgo, setActivityNgo] = useState(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleStatusChange = async (ngo, nextStatus) => {
    await firestoreNgos.updateStatus(ngo.id, nextStatus);
    await firestoreAuditLogs.log({
      actorId: user?.uid,
      actorName: user?.displayName,
      actorRole: "admin",
      action: `NGO_${nextStatus.toUpperCase()}`,
      targetType: "ngo",
      targetId: ngo.id,
      targetName: ngo.name,
      details: `Updated NGO ${ngo.name} status to ${nextStatus}`,
    });
    showToast(`Status for "${ngo.name}" updated to ${nextStatus.toUpperCase()}.`);
    setConfirmState(null);
  };

  const openEditModal = (ngo) => {
    setEditingNgo(ngo);
    setEditForm({
      name: ngo.name || "",
      contactEmail: ngo.contactEmail || "",
      contactPhone: ngo.contactPhone || "",
      city: ngo.city || "",
      location: ngo.location || "",
      website: ngo.website || "",
      registrationNumber: ngo.registrationNumber || "",
      mission: ngo.mission || "",
      description: ngo.description || "",
      causes: (ngo.causes || []).join(", "),
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingNgo) return;
    const updated = {
      ...editingNgo,
      ...editForm,
      organizationName: editForm.name,
      causes: editForm.causes
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean),
    };
    await firestoreNgos.set(updated);
    await firestoreAuditLogs.log({
      actorId: user?.uid,
      actorName: user?.displayName,
      actorRole: "admin",
      action: "NGO_EDITED",
      targetType: "ngo",
      targetId: editingNgo.id,
      targetName: editForm.name,
      details: `Edited NGO details for ${editForm.name}`,
    });
    setEditingNgo(null);
    showToast(`Updated details for "${editForm.name}".`);
  };

  const filtered = useMemo(() => {
    return ngos.filter((n) => {
      const matchStatus = statusFilter === "All" || n.status === statusFilter;
      const q = searchTerm.toLowerCase();
      const matchSearch =
        q === "" ||
        (n.name || "").toLowerCase().includes(q) ||
        (n.city || "").toLowerCase().includes(q) ||
        (n.contactEmail || "").toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [ngos, statusFilter, searchTerm]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const getNgoMetrics = (ngoId) => {
    const ngoEvents = events.filter((e) => e.ngoId === ngoId);
    const ngoRegs = registrations.filter((r) => r.ngoId === ngoId);
    const ngoHours = hoursList
      .filter((h) => h.ngoId === ngoId && h.isVerified)
      .reduce((acc, h) => acc + (Number(h.hours) || 0), 0);
    const ngoCerts = certificates.filter((c) => c.ngoId === ngoId && c.status !== "Revoked");
    return {
      eventsCount: ngoEvents.length,
      registrationsCount: ngoRegs.length,
      approvedCount: ngoRegs.filter((r) => r.status === "Approved" || r.status === "Completed").length,
      hoursDelivered: ngoHours,
      certsIssued: ngoCerts.length,
      eventsList: ngoEvents,
    };
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          NGO Verification &amp; Management
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Approve or reject applications, suspend or activate NGO accounts, edit organization details, and monitor performance.
        </p>
      </div>

      {toastMessage && (
        <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-800 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 text-indigo-600" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-subtle flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Search organization, email, or city..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-slate-500 font-medium">Filter Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-primary"
          >
            <option value="All">All NGOs ({ngos.length})</option>
            <option value="pending">Pending Review</option>
            <option value="verified">Verified / Active</option>
            <option value="suspended">Suspended</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading NGOs...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400 space-y-2">
            <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="font-bold text-slate-700">No NGOs match your filter</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-6">NGO Name &amp; Details</th>
                  <th className="py-3 px-6">Location</th>
                  <th className="py-3 px-6">Live Performance</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((ngo) => {
                  const m = getNgoMetrics(ngo.id);
                  return (
                    <tr key={ngo.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <img
                            src={ngo.logo}
                            alt={ngo.name}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200"
                          />
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              {ngo.name}
                              {ngo.status === "verified" && (
                                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400">{ngo.contactEmail}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-slate-600 font-medium">
                        {ngo.city || ngo.location}
                      </td>
                      <td className="py-4 px-6">
                        <span className="font-bold text-primary">{m.hoursDelivered} Hours</span>
                        <span className="text-[11px] text-slate-400 block">
                          {m.eventsCount} Events · {m.registrationsCount} Regs · {m.certsIssued} Certs
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            ngo.status === "verified"
                              ? "bg-emerald-100 text-emerald-800"
                              : ngo.status === "pending"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {(ngo.status || "pending").toUpperCase()}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {ngo.status === "pending" && (
                            <>
                              <button
                                onClick={() => handleStatusChange(ngo, "verified")}
                                className="px-2.5 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-semibold"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() =>
                                  setConfirmState({
                                    title: "Reject NGO Application",
                                    message: `Reject ${ngo.name}'s NGO application?`,
                                    variant: "danger",
                                    onConfirm: () => handleStatusChange(ngo, "rejected"),
                                  })
                                }
                                className="px-2.5 py-1.5 border border-slate-200 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {ngo.status === "verified" && (
                            <button
                              onClick={() =>
                                setConfirmState({
                                  title: "Suspend NGO Account",
                                  message: `Suspend ${ngo.name}? They will not be able to create events or issue certificates while suspended.`,
                                  variant: "danger",
                                  onConfirm: () => handleStatusChange(ngo, "suspended"),
                                })
                              }
                              className="px-2.5 py-1.5 border border-slate-200 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <Ban className="w-3.5 h-3.5" /> Suspend
                            </button>
                          )}
                          {(ngo.status === "suspended" || ngo.status === "rejected") && (
                            <button
                              onClick={() => handleStatusChange(ngo, "verified")}
                              className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Activate
                            </button>
                          )}
                          <button
                            onClick={() => setActivityNgo({ ngo, metrics: m })}
                            className="p-1.5 text-slate-600 hover:text-primary rounded-lg border border-slate-200"
                            title="View NGO Activity & Performance"
                          >
                            <BarChart3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => openEditModal(ngo)}
                            className="p-1.5 text-slate-600 hover:text-primary rounded-lg border border-slate-200"
                            title="Edit NGO Details"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <Link
                            href={`/ngos/${ngo.id}`}
                            className="p-1.5 text-slate-400 hover:text-primary rounded-lg border border-slate-200"
                            title="View public profile"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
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

      {/* Edit NGO Modal */}
      {editingNgo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Edit NGO Details</h3>
              <button onClick={() => setEditingNgo(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Organization Name</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Email</label>
                  <input
                    type="email"
                    required
                    value={editForm.contactEmail}
                    onChange={(e) => setEditForm({ ...editForm, contactEmail: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={editForm.contactPhone}
                    onChange={(e) => setEditForm({ ...editForm, contactPhone: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={editForm.city}
                    onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Reg. Number</label>
                  <input
                    type="text"
                    value={editForm.registrationNumber}
                    onChange={(e) => setEditForm({ ...editForm, registrationNumber: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Causes (comma-separated)</label>
                <input
                  type="text"
                  value={editForm.causes}
                  onChange={(e) => setEditForm({ ...editForm, causes: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mission</label>
                <textarea
                  rows={2}
                  value={editForm.mission}
                  onChange={(e) => setEditForm({ ...editForm, mission: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingNgo(null)}
                  className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-primary hover:bg-primary-dark text-white font-semibold rounded-lg"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NGO Activity & Performance Modal */}
      {activityNgo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-100 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {activityNgo.ngo.name} — Activity &amp; Performance
                </h3>
                <p className="text-xs text-slate-500">{activityNgo.ngo.contactEmail}</p>
              </div>
              <button onClick={() => setActivityNgo(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="text-lg font-extrabold text-slate-900">{activityNgo.metrics.eventsCount}</div>
                <div className="text-[11px] text-slate-500">Events Hosted</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="text-lg font-extrabold text-slate-900">{activityNgo.metrics.registrationsCount}</div>
                <div className="text-[11px] text-slate-500">Total Regs</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="text-lg font-extrabold text-primary">{activityNgo.metrics.hoursDelivered}</div>
                <div className="text-[11px] text-slate-500">Verified Hours</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="text-lg font-extrabold text-purple-700">{activityNgo.metrics.certsIssued}</div>
                <div className="text-[11px] text-slate-500">Certificates</div>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Hosted Events</h4>
              {activityNgo.metrics.eventsList.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No events created by this NGO yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                  {activityNgo.metrics.eventsList.map((ev) => (
                    <div key={ev.id} className="p-3 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-slate-900">{ev.title}</div>
                        <div className="text-[11px] text-slate-500">
                          {ev.date} · {ev.registeredCount}/{ev.requiredVolunteers} seats
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-800 uppercase">
                        {ev.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmVariant={confirmState?.variant}
        onConfirm={confirmState?.onConfirm}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
