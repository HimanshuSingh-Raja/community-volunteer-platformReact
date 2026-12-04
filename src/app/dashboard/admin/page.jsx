"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { store } from "@/lib/store";
import {
  firestoreNgos,
  firestoreAuditLogs,
  isFirestoreReady,
} from "@/lib/firestoreService";
import {
  useRealtimeEventRegistrations,
  useRealtimeCertificateApplications,
  useRealtimeUsers,
  useRealtimeCampaigns,
  useRealtimeNgos,
  useRealtimeVolunteerHours,
  useRealtimeCertificates,
} from "@/hooks/useRealtime";
import RegistrationManagementPanel from "@/components/admin/RegistrationManagementPanel";
import CertificateManagementPanel from "@/components/admin/CertificateManagementPanel";
import AnnouncementBanner from "@/components/common/AnnouncementBanner";
import Link from "next/link";
import {
  Users,
  Calendar,
  Clock,
  ShieldCheck,
  Check,
  Sparkles,
  Cloud,
  Award,
  ClipboardList,
  BarChart3,
  Building2,
  Hourglass,
  FileCheck2,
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

const COLORS = ["#4338CA", "#6366F1", "#0D9488", "#3b82f6", "#8b5cf6", "#eab308"];

export default function AdminDashboardOverview() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("registrations");
  const [toastMessage, setToastMessage] = useState(null);
  const [isSeeding, setIsSeeding] = useState(false);

  const { registrations } = useRealtimeEventRegistrations({ all: true });
  const { certificateApplications } = useRealtimeCertificateApplications({ all: true });
  const { users } = useRealtimeUsers({ enabled: true });
  const { events } = useRealtimeCampaigns();
  const { ngos } = useRealtimeNgos();
  const { hoursList, totalVerifiedHours, monthlyData } = useRealtimeVolunteerHours(undefined, {
    all: true,
  });
  const { certificates } = useRealtimeCertificates(undefined, undefined, true);

  const pendingNgos = useMemo(() => ngos.filter((n) => n.status === "pending"), [ngos]);

  // All 8 Live KPIs computed directly from Cloud Firestore
  const adminMetrics = useMemo(() => {
    const volunteerUsers = users.filter((u) => u.role === "volunteer");
    const pendingRegistrations = registrations.filter((r) => r.status === "Pending").length;
    const pendingCertRequests = certificateApplications.filter(
      (c) => c.status === "Pending"
    ).length;

    return {
      totalRegisteredVolunteers: volunteerUsers.length,
      totalRegisteredNgos: ngos.length,
      totalEvents: events.length,
      totalEventRegistrations: registrations.length,
      pendingNgoApprovals: pendingNgos.length,
      pendingVolunteerApplications: pendingRegistrations,
      totalVolunteeringHours: totalVerifiedHours,
      certificatesGenerated: certificates.filter((c) => c.status !== "Revoked").length,
      pendingCertRequests,
    };
  }, [
    users,
    ngos,
    events,
    registrations,
    pendingNgos,
    totalVerifiedHours,
    certificates,
    certificateApplications,
  ]);

  const categoryBreakdown = useMemo(() => {
    const catMap = {};
    events.forEach((e) => {
      const cat = e.category || "Other";
      catMap[cat] = (catMap[cat] || 0) + 1;
    });
    return Object.entries(catMap).map(([name, value]) => ({ name, value }));
  }, [events]);

  const handleApproveNgo = async (ngo) => {
    await firestoreNgos.updateStatus(ngo.id, "verified");
    await firestoreAuditLogs.log({
      actorId: user?.uid,
      actorName: user?.displayName,
      actorRole: "admin",
      action: "NGO_APPROVED",
      targetType: "ngo",
      targetId: ngo.id,
      targetName: ngo.name,
      details: `Approved NGO ${ngo.name}`,
    });
    setToastMessage(`Approved ${ngo.name} as a verified NGO partner!`);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleRejectNgo = async (ngo) => {
    await firestoreNgos.updateStatus(ngo.id, "rejected");
    await firestoreAuditLogs.log({
      actorId: user?.uid,
      actorName: user?.displayName,
      actorRole: "admin",
      action: "NGO_REJECTED",
      targetType: "ngo",
      targetId: ngo.id,
      targetName: ngo.name,
      details: `Rejected NGO ${ngo.name}`,
    });
    setToastMessage(`Application for ${ngo.name} has been rejected.`);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSeedDatabase = async () => {
    setIsSeeding(true);
    const result = await store.seedCloudDatabase();
    setIsSeeding(false);
    setToastMessage(result.message);
    setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <div className="space-y-7">
      <AnnouncementBanner role="admin" />

      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-purple-900 rounded-3xl p-6 sm:p-8 text-white shadow-elevated flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-purple-200 text-xs font-semibold backdrop-blur">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-300" />
            Platform Control Center · Cloud Firestore Live
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Admin Management Console
          </h1>
          <p className="text-xs sm:text-sm text-purple-100 max-w-xl">
            Full governance over partner NGOs, volunteers, events, registrations, certificates, announcements, and security audit logs.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/admin/ngos"
            className="px-4 py-2.5 bg-accent hover:bg-accent-hover text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
          >
            NGO Approvals ({adminMetrics.pendingNgoApprovals})
          </Link>
          <Link
            href="/dashboard/admin/website"
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold border border-white/20 transition-colors"
          >
            Website CMS
          </Link>
        </div>
      </div>

      {/* 8 Live Platform KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Total Volunteers
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-slate-900">
            {adminMetrics.totalRegisteredVolunteers}
          </div>
          <Link href="/dashboard/admin/users" className="text-[11px] text-primary font-semibold hover:underline">
            Manage volunteers →
          </Link>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Total NGOs
            </span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-slate-900">
            {adminMetrics.totalRegisteredNgos}
          </div>
          <Link href="/dashboard/admin/ngos" className="text-[11px] text-primary font-semibold hover:underline">
            Manage NGOs →
          </Link>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Total Events
            </span>
            <div className="w-8 h-8 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-slate-900">
            {adminMetrics.totalEvents}
          </div>
          <Link href="/dashboard/admin/events" className="text-[11px] text-primary font-semibold hover:underline">
            Manage events →
          </Link>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Event Registrations
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ClipboardList className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-slate-900">
            {adminMetrics.totalEventRegistrations}
          </div>
          <Link href="/dashboard/admin/registrations" className="text-[11px] text-primary font-semibold hover:underline">
            View registrations →
          </Link>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Pending NGO Approvals
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Hourglass className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-amber-700">
            {adminMetrics.pendingNgoApprovals}
          </div>
          <span className="text-[11px] text-slate-500">Awaiting verification</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Pending Applications
            </span>
            <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-orange-700">
            {adminMetrics.pendingVolunteerApplications}
          </div>
          <span className="text-[11px] text-slate-500">Volunteer requests</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Volunteering Hours
            </span>
            <div className="w-8 h-8 rounded-xl bg-teal-50 text-accent flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-slate-900">
            {adminMetrics.totalVolunteeringHours}
          </div>
          <span className="text-[11px] text-slate-500">{hoursList.length} verified entries</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Certificates Generated
            </span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <FileCheck2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-purple-700">
            {adminMetrics.certificatesGenerated}
          </div>
          <Link href="/dashboard/admin/certificates" className="text-[11px] text-primary font-semibold hover:underline">
            {adminMetrics.pendingCertRequests} requests pending →
          </Link>
        </div>
      </div>

      {/* Section Navigation Tabs */}
      <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-subtle flex flex-wrap gap-1.5">
        <button
          onClick={() => setActiveTab("registrations")}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-all ${
            activeTab === "registrations"
              ? "bg-primary text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          Event Registrations
          {adminMetrics.pendingVolunteerApplications > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                activeTab === "registrations"
                  ? "bg-white text-primary"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {adminMetrics.pendingVolunteerApplications}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("certificates")}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-all ${
            activeTab === "certificates"
              ? "bg-primary text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          }`}
        >
          <Award className="w-4 h-4" />
          Certificate Management
          {adminMetrics.pendingCertRequests > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                activeTab === "certificates"
                  ? "bg-white text-primary"
                  : "bg-purple-100 text-purple-800"
              }`}
            >
              {adminMetrics.pendingCertRequests}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("analytics")}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-all ${
            activeTab === "analytics"
              ? "bg-primary text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Platform Analytics &amp; Pending NGOs
        </button>
      </div>

      {activeTab === "registrations" && <RegistrationManagementPanel />}
      {activeTab === "certificates" && <CertificateManagementPanel />}

      {activeTab === "analytics" && (
        <div className="space-y-8">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-subtle flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-indigo-100 text-indigo-700">
                <Cloud className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Cloud Firestore Status:
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-300">
                    {isFirestoreReady() ? "● Connected Live" : "● Offline"}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  All analytics, registrations, attendance, volunteerHours, certificates, announcements &amp; audit logs are live-synced.
                </p>
              </div>
            </div>

            <button
              onClick={handleSeedDatabase}
              disabled={isSeeding}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              {isSeeding ? "Seeding..." : "Seed Initial Sample Data"}
            </button>
          </div>

          {toastMessage && (
            <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-800 text-xs flex items-center gap-2">
              <Check className="w-4 h-4 text-indigo-600 flex-shrink-0" />
              <span>{toastMessage}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Monthly Verified Volunteer Hours</h3>
                <p className="text-xs text-slate-500">Computed directly from verified Cloud Firestore entries</p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData}>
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
                    <Bar dataKey="hours" name="Verified Hours" fill="#4338CA" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Causes Breakdown</h3>
                <p className="text-xs text-slate-500">Active events by social category</p>
              </div>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown.length > 0 ? categoryBreakdown : [{ name: "No Events", value: 1 }]}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {(categoryBreakdown.length > 0 ? categoryBreakdown : [{ name: "None", value: 1 }]).map((entry, index) => (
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
                {categoryBreakdown.slice(0, 6).map((c, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-slate-600">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: COLORS[i % COLORS.length] }}
                    />
                    <span className="truncate">{c.name} ({c.value})</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Pending NGO Registration Approvals ({pendingNgos.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Verify organizations before allowing them to publish public events and verify hours
                </p>
              </div>
              <Link href="/dashboard/admin/ngos" className="text-xs font-semibold text-primary hover:underline">
                View All NGOs →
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
                      <th className="py-3 px-6">Mission</th>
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
                          {ngo.city || ngo.location}
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex flex-wrap gap-1">
                            {(ngo.causes || []).map((c, i) => (
                              <span key={i} className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                                {c}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-4 px-6 max-w-xs text-slate-600 line-clamp-2">{ngo.mission}</td>
                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleApproveNgo(ngo)}
                              className="px-3 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-sm"
                            >
                              <Check className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              onClick={() => handleRejectNgo(ngo)}
                              className="px-2.5 py-1.5 border border-slate-200 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold"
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
      )}
    </div>
  );
}
