"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { store } from "@/lib/store";
import { VolunteerEvent, NGO } from "@/types";
import OpportunityCard from "@/components/common/OpportunityCard";
import {
  Heart,
  Search,
  Users,
  Building2,
  Clock,
  Award,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  MapPin,
  Calendar,
  Star,
  Quote,
} from "lucide-react";

export default function HomePage() {
  const [events, setEvents] = useState<VolunteerEvent[]>([]);
  const [ngos, setNgos] = useState<NGO[]>([]);
  const [stats, setStats] = useState({
    totalVolunteers: 2840,
    totalNgos: 142,
    totalHoursCompleted: 18450,
    certificatesIssued: 3210,
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categories = [
    "All",
    "Environment",
    "Education",
    "Healthcare",
    "Animal Welfare",
    "Community Development",
  ];

  const loadData = () => {
    setEvents(store.getEvents());
    setNgos(store.getNgos().filter((n) => n.status === "verified"));
    const liveStats = store.getLivePlatformStats();
    setStats({
      totalVolunteers: liveStats.totalVolunteers,
      totalNgos: liveStats.totalNgos,
      totalHoursCompleted: liveStats.totalHoursCompleted,
      certificatesIssued: liveStats.certificatesIssued,
    });
  };

  useEffect(() => {
    loadData();
    window.addEventListener("cvp_store_updated", loadData);
    return () => window.removeEventListener("cvp_store_updated", loadData);
  }, []);

  // Filter events
  const filteredEvents = events.filter((e) => {
    const matchCat = selectedCategory === "All" || e.category === selectedCategory;
    const matchQuery =
      searchQuery === "" ||
      e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.ngoName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchQuery && e.status !== "completed";
  });

  const testimonials = [
    {
      name: "Marcus Lin",
      role: "College Student & Environmental Volunteer",
      image: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80",
      content:
        "ImpactBridge made tracking my service hours seamless. The verified certificates helped me fulfill my university leadership scholarship requirements in record time!",
      verifiedHours: "64 Hours",
    },
    {
      name: "Dr. Evelyn Reed",
      role: "Operations Lead, Green Earth Foundation",
      image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
      content:
        "As an NGO, volunteer coordination used to take 20 hours a week on spreadsheets. With ImpactBridge, application approvals, attendance checks, and certificate issuing are automated.",
      verifiedHours: "Partner NGO",
    },
    {
      name: "Sophia Martinez",
      role: "High School STEM Tutor",
      image: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
      content:
        "The transparent verification is what sets this platform apart. Knowing that every hour I invest in mentoring kids is certified gives real weight to my resume.",
      verifiedHours: "48 Hours",
    },
  ];

  return (
    <div className="flex flex-col min-h-screen">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-950 via-primary to-emerald-900 text-white pt-20 pb-28">
        {/* Subtle decorative background circles */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent/15 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur border border-white/20 text-xs font-semibold text-emerald-200">
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span>Connecting Passionate Volunteers with Verified Non-Profits</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight">
            Turn Your Good Intentions Into{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-white to-amber-300">
              Verified Social Impact
            </span>
          </h1>

          <p className="text-base sm:text-lg text-emerald-100/90 max-w-2xl mx-auto leading-relaxed">
            Discover community initiatives, track your volunteer hours with authenticated NGO verification,
            and earn tamper-proof digital certificates that prove your contributions.
          </p>

          {/* Quick CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Link
              href="/opportunities"
              className="px-6 py-3.5 bg-accent hover:bg-accent-hover text-white rounded-xl font-bold text-sm shadow-lg shadow-orange-950/20 flex items-center gap-2 transition-all transform hover:-translate-y-0.5"
            >
              Explore Volunteer Drives <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/auth/signup"
              className="px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl font-semibold text-sm backdrop-blur transition-all"
            >
              Register Your NGO
            </Link>
          </div>

          {/* Search Box Card */}
          <div className="max-w-3xl mx-auto mt-10 pt-6">
            <div className="bg-white rounded-2xl shadow-2xl p-3 sm:p-4 text-slate-800 flex flex-col sm:flex-row gap-3 items-center border border-slate-100">
              <div className="relative flex-1 w-full">
                <Search className="w-5 h-5 absolute left-3.5 top-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by cause, city, or event (e.g. Tree Planting, San Francisco)..."
                  className="w-full pl-11 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-900"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full sm:w-44 py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-primary"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c === "All" ? "All Categories" : c}
                    </option>
                  ))}
                </select>
                <Link
                  href="/opportunities"
                  className="px-4 py-2.5 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primary-dark shrink-0 flex items-center gap-1.5 shadow-sm"
                >
                  <Search className="w-3.5 h-3.5" />
                  Find
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Platform Statistics Banner */}
      <section className="-mt-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20 w-full">
        <div className="bg-white rounded-2xl shadow-elevated border border-slate-100 grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-100 p-6 sm:p-8">
          <div className="p-4 text-center space-y-1">
            <div className="w-10 h-10 bg-emerald-50 text-primary rounded-xl flex items-center justify-center mx-auto mb-2">
              <Users className="w-5 h-5" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {stats.totalVolunteers.toLocaleString()}+
            </div>
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Active Volunteers
            </div>
          </div>

          <div className="p-4 text-center space-y-1">
            <div className="w-10 h-10 bg-orange-50 text-accent rounded-xl flex items-center justify-center mx-auto mb-2">
              <Clock className="w-5 h-5" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {stats.totalHoursCompleted.toLocaleString()}
            </div>
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Verified Hours
            </div>
          </div>

          <div className="p-4 text-center space-y-1">
            <div className="w-10 h-10 bg-emerald-50 text-primary rounded-xl flex items-center justify-center mx-auto mb-2">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {stats.totalNgos.toLocaleString()}+
            </div>
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Partner NGOs
            </div>
          </div>

          <div className="p-4 text-center space-y-1">
            <div className="w-10 h-10 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center mx-auto mb-2">
              <Award className="w-5 h-5" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {stats.certificatesIssued.toLocaleString()}
            </div>
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Certificates Issued
            </div>
          </div>
        </div>
      </section>

      {/* 3. Upcoming Volunteering Opportunities */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-accent text-xs font-bold uppercase tracking-wider mb-1">
              <Calendar className="w-4 h-4" /> Community Drives
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Upcoming Volunteering Opportunities
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Apply to verified initiatives across your city and start accumulating verified hours.
            </p>
          </div>

          <Link
            href="/opportunities"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary-dark transition-colors shrink-0"
          >
            View All ({events.length}) Opportunities <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Category Pills Filter */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? "bg-primary text-white shadow-sm"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Opportunity Cards Grid */}
        {filteredEvents.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 space-y-3">
            <Search className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No opportunities matched your search</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Try adjusting your search criteria or reset category filters to view all upcoming activities.
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("All");
              }}
              className="px-4 py-2 bg-primary text-white rounded-lg text-xs font-semibold"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.slice(0, 6).map((event) => (
              <OpportunityCard key={event.id} event={event} onApplySuccess={loadData} />
            ))}
          </div>
        )}
      </section>

      {/* 4. How It Works Section */}
      <section id="how-it-works" className="bg-slate-100 py-20 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold text-accent uppercase tracking-wider">
              Transparent & Verified Workflow
            </span>
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight">
              How ImpactBridge Works
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Our 4-step verified workflow ensures non-profits get dependable volunteers and volunteers earn
              tamper-proof recognition for their dedication.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {/* Step 1 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle relative space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-primary font-bold flex items-center justify-center text-sm">
                01
              </div>
              <h3 className="text-base font-bold text-slate-900">Find Opportunities</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Filter activities by cause, location, required skills, and schedule. Submit your application directly to host NGOs.
              </p>
            </div>

            {/* Step 2 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle relative space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-primary font-bold flex items-center justify-center text-sm">
                02
              </div>
              <h3 className="text-base font-bold text-slate-900">Participate & Serve</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Receive registration confirmation, attend on-site or virtual volunteer drives, and contribute your time with passion.
              </p>
            </div>

            {/* Step 3 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle relative space-y-3">
              <div className="w-10 h-10 rounded-xl bg-orange-100 text-accent font-bold flex items-center justify-center text-sm">
                03
              </div>
              <h3 className="text-base font-bold text-slate-900">Hours Verification</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Organizing NGOs take verified attendance and approve exact hours. Accumulated hours are permanently tied to your profile.
              </p>
            </div>

            {/* Step 4 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle relative space-y-3">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-sm">
                04
              </div>
              <h3 className="text-base font-bold text-slate-900">Issue Certificates</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Download high-resolution official PDF certificates equipped with unique verifiable IDs and public authentication links.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Featured Verified NGOs */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-primary text-xs font-bold uppercase tracking-wider mb-1">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Vetted Organizations
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Featured Community Partners
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Every NGO on ImpactBridge undergoes verification by platform administrators.
            </p>
          </div>

          <Link
            href="/ngos"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary-dark transition-colors shrink-0"
          >
            Explore All NGOs ({ngos.length}) <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {ngos.slice(0, 3).map((ngo) => (
            <div
              key={ngo.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-subtle hover:shadow-card transition-all flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center gap-3">
                  <img
                    src={ngo.logo}
                    alt={ngo.name}
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 shadow-sm"
                  />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      {ngo.name}
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    </h3>
                    <span className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      {ngo.city}, {ngo.state || "CA"}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 mt-4 line-clamp-3 leading-relaxed">
                  {ngo.description}
                </p>

                <div className="flex flex-wrap gap-1.5 mt-4">
                  {ngo.causes.map((c, i) => (
                    <span
                      key={i}
                      className="text-[10px] font-semibold bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">
                  {ngo.totalHoursDelivered || 0} Hours Delivered
                </span>
                <Link
                  href={`/ngos/${ngo.id}`}
                  className="font-bold text-primary hover:underline flex items-center gap-1"
                >
                  View Profile <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Testimonials */}
      <section className="bg-emerald-950 text-white py-20 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 relative z-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold text-accent uppercase tracking-wider">
              Stories from our Community
            </span>
            <h2 className="text-3xl font-bold tracking-tight">
              Trusted by Thousands of Volunteers & Organizers
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t, idx) => (
              <div
                key={idx}
                className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-1 text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <Quote className="w-6 h-6 text-emerald-400 opacity-60" />
                  <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed italic">
                    &ldquo;{t.content}&rdquo;
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-4 border-t border-white/10">
                  <img
                    src={t.image}
                    alt={t.name}
                    className="w-10 h-10 rounded-full object-cover border border-white/20"
                  />
                  <div>
                    <h4 className="text-xs font-bold text-white">{t.name}</h4>
                    <p className="text-[11px] text-emerald-300">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Call To Action Banner */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="bg-gradient-to-r from-primary to-emerald-800 rounded-3xl p-8 sm:p-14 text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-4 max-w-xl">
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Ready to Make a Measurable Difference?
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed">
              Join thousands of dedicated individuals and non-profits building stronger communities. Sign up takes less than 60 seconds.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-accent" /> 100% Free for Volunteers
              </div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-accent" /> Verified Credentials
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0 w-full sm:w-auto">
            <Link
              href="/auth/signup"
              className="px-6 py-3.5 bg-accent hover:bg-accent-hover text-white rounded-xl font-bold text-xs shadow-md text-center transition-all"
            >
              Sign Up as Volunteer
            </Link>
            <Link
              href="/auth/signup"
              className="px-6 py-3.5 bg-white text-primary hover:bg-emerald-50 rounded-xl font-bold text-xs shadow-md text-center transition-all"
            >
              Register as NGO
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
