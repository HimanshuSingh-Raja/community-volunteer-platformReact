"use client";

import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRealtimeCampaigns } from "@/hooks/useRealtime";
import { firestoreEvents, firestoreAuditLogs } from "@/lib/firestoreService";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import Link from "next/link";
import {
  Calendar,
  PlusCircle,
  MapPin,
  Trash2,
  ExternalLink,
  CheckCircle,
  Edit,
  X,
} from "lucide-react";

export default function NgoEventsPage() {
  const { user, ngo } = useAuth();
  const currentNgoId = ngo?.id || user?.ngoId;
  const isNgoVerified = ngo?.status === "verified" || ngo?.status === "active";
  const { events } = useRealtimeCampaigns(currentNgoId);

  const [search, setSearch] = useState("");
  const [toastMsg, setToastMsg] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [editingEvent, setEditingEvent] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editVolunteers, setEditVolunteers] = useState(10);
  const [editStatus, setEditStatus] = useState("upcoming");

  const handleDelete = async (ev) => {
    await firestoreEvents.delete(ev.id);
    await firestoreAuditLogs.log({
      actorId: user?.uid,
      actorName: ngo?.name || user?.displayName,
      actorRole: "ngo",
      action: "NGO_EVENT_DELETED",
      targetType: "event",
      targetId: ev.id,
      targetName: ev.title,
    });
    setConfirmDelete(null);
    setToastMsg(`"${ev.title}" has been deleted.`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const openEditModal = (ev) => {
    setEditingEvent(ev);
    setEditTitle(ev.title);
    setEditDesc(ev.description);
    setEditDate(ev.date);
    setEditVolunteers(ev.requiredVolunteers);
    setEditStatus(ev.status || "upcoming");
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingEvent) return;

    const updated = {
      ...editingEvent,
      title: editTitle,
      description: editDesc,
      date: editDate,
      requiredVolunteers: Number(editVolunteers) || editingEvent.requiredVolunteers,
      status: editStatus,
      updatedAt: new Date().toISOString(),
    };

    await firestoreEvents.set(updated);
    setToastMsg(`Updated event "${editTitle}" successfully!`);
    setTimeout(() => setToastMsg(null), 3000);
    setEditingEvent(null);
  };

  const filtered = events.filter(
    (e) =>
      (e.title || "").toLowerCase().includes(search.toLowerCase()) ||
      (e.category || "").toLowerCase().includes(search.toLowerCase()) ||
      (e.city || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Manage Volunteering Events
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Create, monitor, and coordinate your organization&apos;s volunteer campaigns in Cloud Firestore.
          </p>
        </div>

        <Link
          href="/dashboard/ngo/events/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-semibold shadow-sm self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" /> Create New Event
        </Link>
      </div>

      {toastMsg && (
        <div className="bg-indigo-50 border border-indigo-200 text-indigo-800 p-3 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-indigo-600" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="flex gap-4">
        <input
          type="text"
          placeholder="Filter campaigns by title, category, or city..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 max-w-md px-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No Events Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {isNgoVerified
              ? "Publish your first volunteering opportunity to start engaging volunteers."
              : "Once an Administrator verifies your NGO, you can publish events here."}
          </p>
          {isNgoVerified && (
            <Link
              href="/dashboard/ngo/events/new"
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-xs font-semibold hover:bg-primary-dark"
            >
              <PlusCircle className="w-4 h-4" /> Create Event
            </Link>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-subtle">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-400 uppercase border-b border-slate-100">
                <tr>
                  <th className="py-3.5 px-6">Event Details</th>
                  <th className="py-3.5 px-6">Category</th>
                  <th className="py-3.5 px-6">Date &amp; Schedule</th>
                  <th className="py-3.5 px-6">Volunteers</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((ev) => {
                  const percent = Math.min(
                    100,
                    Math.round(((ev.registeredCount || 0) / (ev.requiredVolunteers || 1)) * 100)
                  );
                  return (
                    <tr key={ev.id} className="hover:bg-slate-50/50">
                      <td className="py-4 px-6">
                        <div className="font-bold text-slate-900">{ev.title}</div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3" />
                          {ev.city} ({ev.locationType})
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-[11px] bg-indigo-50 text-indigo-800 px-2.5 py-0.5 rounded-full font-medium">
                          {ev.category}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <div className="font-semibold text-slate-800">{ev.date}</div>
                        <div className="text-[11px] text-slate-500">
                          {ev.startTime} - {ev.endTime} ({ev.durationHours} hrs)
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-bold text-slate-800">
                            {ev.registeredCount || 0} / {ev.requiredVolunteers}
                          </span>
                          <span className="text-[10px] text-slate-400">({percent}%)</span>
                        </div>
                        <div className="w-24 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-primary h-full rounded-full" style={{ width: `${percent}%` }} />
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            ev.status === "completed"
                              ? "bg-slate-100 text-slate-700"
                              : "bg-indigo-100 text-indigo-800"
                          }`}
                        >
                          {(ev.status || "upcoming").toUpperCase()}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right space-x-2">
                        <Link
                          href={`/opportunities/${ev.id}`}
                          className="p-1.5 text-slate-500 hover:text-primary inline-block"
                          title="View public page"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                        {isNgoVerified && (
                          <>
                            <button
                              onClick={() => openEditModal(ev)}
                              className="p-1.5 text-slate-500 hover:text-primary inline-block"
                              title="Edit event"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setConfirmDelete(ev)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 inline-block"
                              title="Delete event"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden">
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
              <h3 className="text-base font-bold">Edit Event Details</h3>
              <button onClick={() => setEditingEvent(null)} className="p-1 rounded-lg text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Event Title</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  required
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Capacity</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={editVolunteers}
                    onChange={(e) => setEditVolunteers(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="upcoming">upcoming</option>
                    <option value="active">active</option>
                    <option value="completed">completed</option>
                  </select>
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary text-white text-xs font-semibold rounded-lg hover:bg-primary-dark"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmDelete)}
        title="Delete Event"
        message={`Permanently delete "${confirmDelete?.title}"?`}
        confirmVariant="danger"
        onConfirm={() => handleDelete(confirmDelete)}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
