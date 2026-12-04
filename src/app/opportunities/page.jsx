"use client";

import React, { useState } from "react";
import { useRealtimeCampaigns } from "@/hooks/useRealtime";
import OpportunityCard from "@/components/common/OpportunityCard";
import { Search, Filter, Compass } from "lucide-react";

export default function OpportunitiesPage() {
  const { events } = useRealtimeCampaigns();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedLocationType, setSelectedLocationType] = useState("All");
  const [selectedDate, setSelectedDate] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const categories = [
    "All",
    "Environment",
    "Education",
    "Healthcare",
    "Animal Welfare",
    "Community Development",
  ];

  const locationTypes = ["All", "on-site", "remote", "hybrid"];

  const filteredEvents = events.filter((e) => {
    const isApproved = (e.approvalStatus || "approved") === "approved";
    const matchCat = selectedCategory === "All" || e.category === selectedCategory;
    const matchLoc =
      selectedLocationType === "All" || e.locationType.toLowerCase() === selectedLocationType.toLowerCase();
    const matchDate = !selectedDate || e.date === selectedDate;
    const matchAvail = !onlyAvailable || e.registeredCount < e.requiredVolunteers;
    const matchSearch =
      search === "" ||
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      e.city.toLowerCase().includes(search.toLowerCase()) ||
      (e.address && e.address.toLowerCase().includes(search.toLowerCase())) ||
      e.ngoName.toLowerCase().includes(search.toLowerCase()) ||
      e.skillsRequired.some((s) => s.toLowerCase().includes(search.toLowerCase()));

    return isApproved && matchCat && matchLoc && matchDate && matchAvail && matchSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-accent uppercase tracking-wider">
          <Compass className="w-4 h-4" /> Opportunities Directory
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Explore Volunteering Opportunities
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
          Discover verified community events, submit applications directly to organizations, and start earning certified volunteer hours.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-subtle space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Keyword Search */}
          <div className="md:col-span-4 relative">
            <Search className="w-4 h-4 absolute left-3 top-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by keywords, skills, city, or NGO..."
              className="w-full pl-9 pr-3 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
            />
          </div>

          {/* Category Dropdown */}
          <div className="md:col-span-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-primary"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === "All" ? "All Categories" : c}
                </option>
              ))}
            </select>
          </div>

          {/* Location Type */}
          <div className="md:col-span-2">
            <select
              value={selectedLocationType}
              onChange={(e) => setSelectedLocationType(e.target.value)}
              className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-primary capitalize"
            >
              {locationTypes.map((loc) => (
                <option key={loc} value={loc}>
                  {loc === "All" ? "All Formats" : loc}
                </option>
              ))}
            </select>
          </div>

          {/* Date Filter */}
          <div className="md:col-span-2">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label="Filter by date"
              className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-primary"
            />
          </div>

          {/* Open Seats Toggle */}
          <div className="md:col-span-2 flex items-center justify-start md:justify-center">
            <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="w-4 h-4 text-primary rounded border-slate-300 focus:ring-primary"
              />
              <span>Open seats only</span>
            </label>
          </div>
        </div>

        {/* Active Filters Display */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
          <span>
            Showing <strong className="text-slate-800">{filteredEvents.length}</strong> matching opportunities
          </span>
          {(search || selectedCategory !== "All" || selectedLocationType !== "All" || selectedDate || onlyAvailable) && (
            <button
              onClick={() => {
                setSearch("");
                setSelectedCategory("All");
                setSelectedLocationType("All");
                setSelectedDate("");
                setOnlyAvailable(false);
              }}
              className="text-primary hover:underline font-semibold"
            >
              Clear all filters
            </button>
          )}
        </div>
      </div>

      {/* Opportunities Grid */}
      {filteredEvents.length === 0 ? (
        <div className="bg-white rounded-2xl p-16 text-center border border-slate-200 space-y-3">
          <Filter className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No opportunities match the criteria</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your search terms or uncheck filters to view available drives.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((event) => (
            <OpportunityCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
