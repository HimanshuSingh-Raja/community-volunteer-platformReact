"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { store } from "@/lib/store";
import { realtimeBus } from "@/lib/realtimeSync";
import { PlatformStats, NGO, User, VolunteerEvent } from "@/types";
import Link from "next/link";
import {
  Users,
  Building2,
  Calendar,
  Clock,
  ShieldCheck,
  Check,
  X,
  ArrowRight,
  Sparkles,
  PieChart as PieIcon,
  Database,
  Cloud,
  RefreshCw,
  HardDrive,
  Info,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const COLORS = ["#0F5132", "#16a34a", "#F97316", "#3b82f6", "#8b5cf6", "#eab308"];

export default function AdminDashboardOverview() {
  const { user } = useAuth();
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [pendingNgos, setPendingNgos] = useState<NGO[]>([]);
  const [recentUsers, setRecentUsers] = useState<User[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const isCloudActive = store.isCloudConnected();

  const loadData = () => {
    const liveStats = store.getLivePlatformStats();
    setStats(liveStats);
    setPendingNgos(store.getNgos().filter((n) => n.status === "pending"));
    setRecentUsers(store.getUsers().slice(0, 5));
  };

  useEffect(() => {
    loadData();
    window.addEventListener("cvp_store_updated", loadData);
    const unsub = realtimeBus.subscribe("*", loadData);
    return () => {
      window.removeEventListener("cvp_store_updated", loadData);
      unsub();
    };
  }, []);

  const handleApproveNgo = (id: string, name: string) => {
    store.updateNgoStatus(id, "verified");
    setToastMessage(`Approved ${name} as a verified NGO partner!`);
    setTimeout(() => setToastMessage(null), 3500);
    loadData();
  };

  const handleRejectNgo = (id: string, name: string) => {
    store.updateNgoStatus(id, "rejected");
    setToastMessage(`Application for ${name} has been rejected.`);
    setTimeout(() => setToastMessage(null), 3500);
    loadData();
  };

  const handleSeedDatabase = async () => {
    setIsSeeding(true);
    const result = await store.seedCloudDatabase();
    setIsSeeding(false);
    setToastMessage(result.message);
    setTimeout(() => setToastMessage(null), 4000);
    loadData();
  };

  const handleSyncCloud = async () => {
    setIsSyncing(true);
    const success = await store.syncFromFirestore();
    setIsSyncing(false);
    if (success) {
      setToastMessage("Successfully synchronized records from Cloud Firestore!");
    } else {
      setToastMessage(
        isCloudActive
          ? "Sync completed. Client already has the latest state."
          : "Firebase keys not set in .env.local. Running in resilient local storage engine."
      );
    }
    setTimeout(() => setToastMessage(null), 4000);
    loadData();
  };

  const handleResetData = () => {
    if (confirm("Reset local demonstration data to baseline initial records?")) {
      store.resetAll();
      setToastMessage("Data reset to initial platform baseline.");
      setTimeout(() => setToastMessage(null), 3000);
      loadData();
    }
  };

  if (!stats) return null;

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-purple-900 rounded-3xl p-6 sm:p-8 text-white shadow-elevated flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-purple-200 text-xs font-semibold backdrop-blur">
            <ShieldCheck className="w-3.5 h-3.5 text-accent" />
            Platform Control Center
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Admin Management Console
          </h1>
          <p className="text-xs sm:text-sm text-purple-100 max-w-xl">
            Real-time analytics, NGO authentication pipelines, user audits, and verified credential management.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/admin/ngos"
            className="px-4 py-2.5 bg-accent hover:bg-accent-hover text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5 transition-colors"
          >
            Review NGOs ({pendingNgos.length})
          </Link>
          <Link
            href="/dashboard/admin/users"
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold border border-white/20 transition-colors"
          >
            Manage Users
          </Link>
        </div>
      </div>

      {/* Database & Cloud Architecture Engine Status */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-subtle flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              isCloudActive
                ? "bg-emerald-100 text-emerald-700"
                : "bg-blue-100 text-blue-700"
            }`}
          >
            {isCloudActive ? <Cloud className="w-5 h-5" /> : <Database className="w-5 h-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Database Architecture Layer:
              </h3>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  isCloudActive
                    ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                    : "bg-blue-100 text-blue-800 border border-blue-300"
                }`}
              >
                {isCloudActive ? "● Cloud Firestore Live Sync" : "● Resilient Local Engine Active"}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {isCloudActive
                ? "Real-time sync to Google Cloud Firestore collections: users, ngos, events, applications, certificates."
                : "Offline & viva-ready: reads/writes execute with zero latency. Add Firebase keys in .env.local for Cloud Firestore."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleSeedDatabase}
            disabled={isSeeding}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
            title="Populate Cloud Firestore collections with complete initial mock dataset"
          >
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            {isSeeding ? "Seeding..." : "Seed Cloud Firestore"}
          </button>

          <button
            onClick={handleSyncCloud}
            disabled={isSyncing}
            className="px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
            Sync Remote
          </button>

          <button
            onClick={handleResetData}
            className="px-3 py-2 border border-rose-200 text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-semibold transition-colors"
          >
            Reset Store
          </button>
        </div>
      </div>

      {toastMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2 animate-in fade-in duration-150">
          <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Volunteers
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-extrabold text-slate-900">
              {stats.totalVolunteers.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500 ml-1.5">Registered</span>
          </div>
          <Link href="/dashboard/admin/users" className="mt-2 text-[11px] text-primary font-semibold hover:underline">
            View user directory →
          </Link>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Registered NGOs
            </span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-extrabold text-slate-900">
              {stats.totalNgos.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500 ml-1.5">Organizations</span>
          </div>
          <div className="mt-2 text-[11px] text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded w-fit">
            {pendingNgos.length} pending approval
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Activities
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-primary flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-extrabold text-slate-900">
              {stats.totalEvents.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500 ml-1.5">Drives</span>
          </div>
          <Link href="/dashboard/admin/events" className="mt-2 text-[11px] text-primary font-semibold hover:underline">
            Monitor events →
          </Link>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Verified Hours
            </span>
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-accent flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-extrabold text-slate-900">
              {stats.totalHoursCompleted.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500 ml-1.5">Delivered</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            {stats.certificatesIssued.toLocaleString()} credentials issued
          </div>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Growth Bar Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Monthly Volunteer Hours Growth</h3>
              <p className="text-xs text-slate-500">Platform-wide verified volunteering hours delivered</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-primary rounded-lg">
              +28% vs previous period
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="hours" name="Verified Hours" fill="#0F5132" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Categories Pie Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Causes Breakdown</h3>
            <p className="text-xs text-slate-500">Active campaigns by social category</p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.categoryBreakdown}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {stats.categoryBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {stats.categoryBreakdown.slice(0, 4).map((c, i) => (
              <div key={i} className="flex items-center gap-1.5 text-slate-600">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: COLORS[i % COLORS.length] }}
                />
                <span className="truncate">{c.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pending NGO Approvals Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Pending NGO Registration Approvals ({pendingNgos.length})
            </h3>
            <p className="text-xs text-slate-500">
              Verify legal registration and mission before allowing organizations to publish public events
            </p>
          </div>
          <Link
            href="/dashboard/admin/ngos"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Manage All NGOs →
          </Link>
        </div>

        {pendingNgos.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            No NGO registrations awaiting administrator verification right now.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-6">Organization</th>
                  <th className="py-3 px-6">Location</th>
                  <th className="py-3 px-6">Causes</th>
                  <th className="py-3 px-6">Mission / Purpose</th>
                  <th className="py-3 px-6 text-right">Approval Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingNgos.map((ngo) => (
                  <tr key={ngo.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <img
                          src={ngo.logo}
                          alt={ngo.name}
                          className="w-9 h-9 rounded-xl object-cover border border-slate-200"
                        />
                        <div>
                          <div className="font-bold text-slate-900">{ngo.name}</div>
                          <div className="text-[11px] text-slate-400">{ngo.contactEmail}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-slate-600 font-medium">
                      {ngo.city}, {ngo.state || "CA"}
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex flex-wrap gap-1">
                        {ngo.causes.map((c, i) => (
                          <span
                            key={i}
                            className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-4 px-6 max-w-xs text-slate-600 line-clamp-2">
                      {ngo.mission}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleApproveNgo(ngo.id, ngo.name)}
                          className="px-3 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-sm transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => handleRejectNgo(ngo.id, ngo.name)}
                          className="px-2.5 py-1.5 border border-slate-200 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
