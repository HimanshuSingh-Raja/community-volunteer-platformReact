"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  useRealtimeCampaigns,
  useRealtimeNgos,
  useRealtimeEventRegistrations,
} from "@/hooks/useRealtime";
import {
  firestoreEvents,
  firestoreEventRegistrations,
  firestoreAuditLogs,
} from "@/lib/firestoreService";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import Pagination from "@/components/common/Pagination";
import Link from "next/link";
import {
  Search,
  MapPin,
  ExternalLink,
  Trash2,
  CheckCircle2,
  PlusCircle,
  Edit,
  Users,
  X,
  Check,
} from "lucide-react";

const PAGE_SIZE = 8;

export default function AdminEventsPage() {
  const { user } = useAuth();
  const { events, loading } = useRealtimeCampaigns();
  const { ngos } = useRealtimeNgos();
  const { registrations } = useRealtimeEventRegistrations({ all: true });

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [approvalFilter, setApprovalFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [toastMsg, setToastMsg] = useState(null);
  const [confirmState, setConfirmState] = useState(null);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [formState, setFormState] = useState({
    title: "",
    ngoId: "",
    category: "Environment",
    date: "2026-04-15",
    startTime: "09:00",
    endTime: "13:00",
    durationHours: 4,
    locationType: "on-site",
    city: "San Francisco",
    address: "",
    requiredVolunteers: 20,
    applicationDeadline: "2026-04-12",
    status: "upcoming",
    approvalStatus: "approved",
    description: "",
  });

  const [regsModalEvent, setRegsModalEvent] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const openCreateModal = () => {
    setEditingEvent(null);
    const defaultNgo = ngos[0];
    setFormState({
      title: "",
      ngoId: defaultNgo?.id || "",
      category: "Environment",
      date: new Date().toISOString().split("T")[0],
      startTime: "09:00",
      endTime: "13:00",
      durationHours: 4,
      locationType: "on-site",
      city: defaultNgo?.city || "San Francisco",
      address: "",
      requiredVolunteers: 20,
      applicationDeadline: new Date().toISOString().split("T")[0],
      status: "upcoming",
      approvalStatus: "approved",
      description: "",
    });
    setFormModalOpen(true);
  };

  const openEditModal = (ev) => {
    setEditingEvent(ev);
    setFormState({
      title: ev.title || "",
      ngoId: ev.ngoId || "",
      category: ev.category || "Environment",
      date: ev.date || "",
      startTime: ev.startTime || "09:00",
      endTime: ev.endTime || "13:00",
      durationHours: ev.durationHours || 4,
      locationType: ev.locationType || "on-site",
      city: ev.city || "",
      address: ev.address || "",
      requiredVolunteers: ev.requiredVolunteers || 10,
      applicationDeadline: ev.applicationDeadline || ev.date || "",
      status: ev.status || "upcoming",
      approvalStatus: ev.approvalStatus || "approved",
      description: ev.description || "",
    });
    setFormModalOpen(true);
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    const matchedNgo = ngos.find((n) => n.id === formState.ngoId);
    const payload = {
      ...(editingEvent || {}),
      id: editingEvent?.id || `event-${Date.now()}`,
      ngoId: formState.ngoId,
      ngoName: matchedNgo?.name || editingEvent?.ngoName || "ImpactBridge Partner NGO",
      ngoLogo:
        matchedNgo?.logo ||
        editingEvent?.ngoLogo ||
        "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=150&auto=format&fit=crop&q=80",
      title: formState.title,
      description: formState.description,
      category: formState.category,
      date: formState.date,
      startTime: formState.startTime,
      endTime: formState.endTime,
      durationHours: Number(formState.durationHours) || 4,
      locationType: formState.locationType,
      city: formState.city,
      address: formState.address,
      requiredVolunteers: Number(formState.requiredVolunteers) || 10,
      registeredCount: editingEvent?.registeredCount || 0,
      attendedCount: editingEvent?.attendedCount || 0,
      skillsRequired: editingEvent?.skillsRequired || ["Teamwork", "Community Outreach"],
      applicationDeadline: formState.applicationDeadline,
      status: formState.status,
      approvalStatus: formState.approvalStatus,
      bannerImage:
        editingEvent?.bannerImage ||
        "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=1000&auto=format&fit=crop&q=80",
    };

    await firestoreEvents.set(payload);
    await firestoreAuditLogs.log({
      actorId: user?.uid,
      actorName: user?.displayName,
      actorRole: "admin",
      action: editingEvent ? "EVENT_EDITED" : "EVENT_CREATED",
      targetType: "event",
      targetId: payload.id,
      targetName: payload.title,
      details: `${editingEvent ? "Updated" : "Created"} event ${payload.title}`,
    });
    setFormModalOpen(false);
    showToast(`Event "${payload.title}" saved successfully.`);
  };

  const handleDelete = async (ev) => {
    await firestoreEvents.delete(ev.id);
    await firestoreAuditLogs.log({
      actorId: user?.uid,
      actorName: user?.displayName,
      actorRole: "admin",
      action: "EVENT_DELETED",
      targetType: "event",
      targetId: ev.id,
      targetName: ev.title,
      details: `Deleted event ${ev.title}`,
    });
    setConfirmState(null);
    showToast(`Event "${ev.title}" removed.`);
  };

  const handleApprovalOrStatus = async (ev, updates, actionName) => {
    await firestoreEvents.updateApprovalAndStatus(ev.id, updates);
    await firestoreAuditLogs.log({
      actorId: user?.uid,
      actorName: user?.displayName,
      actorRole: "admin",
      action: actionName,
      targetType: "event",
      targetId: ev.id,
      targetName: ev.title,
      details: JSON.stringify(updates),
    });
    showToast(`Updated "${ev.title}" successfully.`);
  };

  const filtered = useMemo(() => {
    return events.filter((e) => {
      const matchCat = categoryFilter === "All" || e.category === categoryFilter;
      const matchApp =
        approvalFilter === "All" || (e.approvalStatus || "approved") === approvalFilter;
      const q = search.toLowerCase();
      const matchSearch =
        q === "" ||
        (e.title || "").toLowerCase().includes(q) ||
        (e.ngoName || "").toLowerCase().includes(q) ||
        (e.city || "").toLowerCase().includes(q);
      return matchCat && matchApp && matchSearch;
    });
  }, [events, categoryFilter, approvalFilter, search]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const modalRegs = useMemo(() => {
    if (!regsModalEvent) return [];
    return registrations.filter((r) => r.eventId === regsModalEvent.id);
  }, [regsModalEvent, registrations]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Platform Event Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Create, edit, delete, approve/reject NGO events, manage statuses, and inspect event registrations.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold shadow-sm inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" /> Create Event
        </button>
      </div>

      {toastMsg && (
        <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-indigo-600" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-subtle grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-6 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search event title, NGO, or city..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
          >
            <option value="All">All Categories</option>
            <option value="Environment">Environment</option>
            <option value="Education">Education</option>
            <option value="Healthcare">Healthcare</option>
            <option value="Animal Welfare">Animal Welfare</option>
            <option value="Community Development">Community Development</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={approvalFilter}
            onChange={(e) => {
              setApprovalFilter(e.target.value);
              setPage(1);
            }}
            className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
          >
            <option value="All">All Approvals</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending Approval</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading events...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">No events matched your filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-5">Event &amp; Host NGO</th>
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-5">Registrations</th>
                  <th className="py-3 px-5">Approval</th>
                  <th className="py-3 px-5">Event Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((ev) => {
                  const evRegsCount = registrations.filter((r) => r.eventId === ev.id).length;
                  const approval = ev.approvalStatus || "approved";
                  return (
                    <tr key={ev.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-5">
                        <div className="font-bold text-slate-900">{ev.title}</div>
                        <div className="text-[11px] text-primary font-medium">{ev.ngoName}</div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3" />
                          {ev.city} ({ev.locationType}) · {ev.category}
                        </div>
                      </td>
                      <td className="py-4 px-5 text-slate-600 font-medium">
                        {ev.date}
                        <span className="block text-[11px] text-slate-400">{ev.durationHours} hrs</span>
                      </td>
                      <td className="py-4 px-5">
                        <button
                          onClick={() => setRegsModalEvent(ev)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 hover:bg-indigo-100 font-bold"
                        >
                          <Users className="w-3.5 h-3.5" />
                          {evRegsCount} ({ev.registeredCount}/{ev.requiredVolunteers})
                        </button>
                      </td>
                      <td className="py-4 px-5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                            approval === "approved"
                              ? "bg-emerald-100 text-emerald-800"
                              : approval === "pending"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {approval}
                        </span>
                      </td>
                      <td className="py-4 px-5">
                        <select
                          value={ev.status || "upcoming"}
                          onChange={(e) =>
                            handleApprovalOrStatus(
                              ev,
                              { status: e.target.value },
                              "EVENT_STATUS_UPDATED"
                            )
                          }
                          className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-700"
                        >
                          <option value="upcoming">upcoming</option>
                          <option value="active">active</option>
                          <option value="completed">completed</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {approval !== "approved" && (
                            <button
                              onClick={() =>
                                handleApprovalOrStatus(
                                  ev,
                                  { approvalStatus: "approved" },
                                  "EVENT_APPROVED"
                                )
                              }
                              className="px-2 py-1 bg-emerald-600 text-white rounded-lg text-[11px] font-semibold inline-flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" /> Approve
                            </button>
                          )}
                          {approval !== "rejected" && (
                            <button
                              onClick={() =>
                                handleApprovalOrStatus(
                                  ev,
                                  { approvalStatus: "rejected" },
                                  "EVENT_REJECTED"
                                )
                              }
                              className="px-2 py-1 border border-slate-200 text-rose-600 hover:bg-rose-50 rounded-lg text-[11px] font-semibold"
                            >
                              Reject
                            </button>
                          )}
                          <button
                            onClick={() => openEditModal(ev)}
                            className="p-1.5 text-slate-500 hover:text-primary rounded-lg border border-slate-200"
                            title="Edit event"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <Link
                            href={`/opportunities/${ev.id}`}
                            className="p-1.5 text-slate-500 hover:text-primary rounded-lg border border-slate-200"
                            title="View public page"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            onClick={() =>
                              setConfirmState({
                                title: "Delete Event",
                                message: `Permanently delete "${ev.title}" from Firestore?`,
                                onConfirm: () => handleDelete(ev),
                              })
                            }
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg border border-slate-200"
                            title="Delete event"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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

      {/* Create / Edit Event Modal */}
      {formModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-100 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {editingEvent ? "Edit Event" : "Create New Platform Event"}
              </h3>
              <button onClick={() => setFormModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Event Title *</label>
                  <input
                    type="text"
                    required
                    value={formState.title}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Host NGO *</label>
                  <select
                    required
                    value={formState.ngoId}
                    onChange={(e) => setFormState({ ...formState, ngoId: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="">Select NGO...</option>
                    {ngos.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={formState.category}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="Environment">Environment</option>
                    <option value="Education">Education</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Animal Welfare">Animal Welfare</option>
                    <option value="Community Development">Community Development</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Event Date *</label>
                  <input
                    type="date"
                    required
                    value={formState.date}
                    onChange={(e) => setFormState({ ...formState, date: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Duration (hrs)</label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={formState.durationHours}
                    onChange={(e) => setFormState({ ...formState, durationHours: Number(e.target.value) })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={formState.city}
                    onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Format</label>
                  <select
                    value={formState.locationType}
                    onChange={(e) => setFormState({ ...formState, locationType: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="on-site">on-site</option>
                    <option value="remote">remote</option>
                    <option value="hybrid">hybrid</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Seats Capacity</label>
                  <input
                    type="number"
                    min={1}
                    value={formState.requiredVolunteers}
                    onChange={(e) =>
                      setFormState({ ...formState, requiredVolunteers: Number(e.target.value) })
                    }
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={formState.description}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setFormModalOpen(false)}
                  className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-primary hover:bg-primary-dark text-white font-semibold rounded-lg"
                >
                  {editingEvent ? "Update Event" : "Create Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Registrations for Event Modal */}
      {regsModalEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-100 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Registrations: {regsModalEvent.title}
                </h3>
                <p className="text-xs text-slate-500">{modalRegs.length} total volunteer registrations</p>
              </div>
              <button onClick={() => setRegsModalEvent(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalRegs.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">No volunteers registered for this event yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl text-xs">
                {modalRegs.map((r) => (
                  <div key={r.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">{r.volunteerName}</div>
                      <div className="text-[11px] text-slate-500">
                        {r.email} {r.phone ? `· ${r.phone}` : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-800">
                        {r.status}
                      </span>
                      {r.status !== "Approved" && (
                        <button
                          onClick={() =>
                            firestoreEventRegistrations.updateStatus(
                              r.registrationId || r.id,
                              "Approved",
                              "",
                              user?.displayName || "Admin"
                            )
                          }
                          className="px-2.5 py-1 bg-primary text-white rounded-lg text-[11px] font-semibold"
                        >
                          Approve
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmVariant="danger"
        onConfirm={confirmState?.onConfirm}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
