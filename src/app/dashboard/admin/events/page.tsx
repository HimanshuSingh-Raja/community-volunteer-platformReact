"use client";

import React, { useState, useEffect } from "react";
import { store } from "@/lib/store";
import { VolunteerEvent } from "@/types";
import Link from "next/link";
import { Calendar, Search, MapPin, ExternalLink, Trash2, CheckCircle2 } from "lucide-react";

export default function AdminEventsPage() {
  const [events, setEvents] = useState<VolunteerEvent[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [deletedMsg, setDeletedMsg] = useState<string | null>(null);

  const loadData = () => {
    setEvents(store.getEvents());
  };

  useEffect(() => {
    loadData();
    window.addEventListener("cvp_store_updated", loadData);
    return () => window.removeEventListener("cvp_store_updated", loadData);
  }, []);

  const handleDelete = (id: string, title: string) => {
    if (confirm(`Admin Action: Permanently remove "${title}" from the platform?`)) {
      store.deleteEvent(id);
      setDeletedMsg(`Event "${title}" was removed.`);
      setTimeout(() => setDeletedMsg(null), 3000);
      loadData();
    }
  };

  const filtered = events.filter((e) => {
    const matchCat = categoryFilter === "All" || e.category === categoryFilter;
    const matchSearch =
      search === "" ||
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      e.ngoName.toLowerCase().includes(search.toLowerCase()) ||
      e.city.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Platform Activities Monitor
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Supervise all active, upcoming, and completed volunteering initiatives across partner NGOs.
        </p>
      </div>

      {deletedMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{deletedMsg}</span>
        </div>
      )}

      {/* Filter / Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-subtle flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search event title, NGO, or city..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-slate-500 font-medium">Category:</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-primary"
          >
            <option value="All">All Categories</option>
            <option value="Environment">Environment</option>
            <option value="Education">Education</option>
            <option value="Healthcare">Healthcare</option>
            <option value="Animal Welfare">Animal Welfare</option>
            <option value="Community Development">Community Development</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-6">Event & Host NGO</th>
                <th className="py-3 px-6">Category</th>
                <th className="py-3 px-6">Date</th>
                <th className="py-3 px-6">Seats Filled</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-4 px-6">
                    <div className="font-bold text-slate-900">{ev.title}</div>
                    <div className="text-[11px] text-primary font-medium">{ev.ngoName}</div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3" />
                      {ev.city} ({ev.locationType})
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">
                      {ev.category}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-slate-600 font-medium">
                    {ev.date}
                    <span className="block text-[11px] text-slate-400">
                      {ev.durationHours} hrs duration
                    </span>
                  </td>
                  <td className="py-4 px-6 font-bold text-slate-800">
                    {ev.registeredCount} / {ev.requiredVolunteers}
                  </td>
                  <td className="py-4 px-6">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        ev.status === "completed"
                          ? "bg-slate-100 text-slate-700"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {ev.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right space-x-2">
                    <Link
                      href={`/opportunities/${ev.id}`}
                      className="p-1.5 text-slate-500 hover:text-primary rounded-lg border border-slate-200 inline-block"
                      title="View public details"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      onClick={() => handleDelete(ev.id, ev.title)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg border border-slate-200 inline-block"
                      title="Admin remove event"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
