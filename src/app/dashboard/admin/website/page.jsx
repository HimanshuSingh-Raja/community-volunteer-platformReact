"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  useRealtimePlatformConfig,
  useRealtimeAnnouncements,
  useRealtimeCampaigns,
  useRealtimeUsers,
  useRealtimeNgos,
  useRealtimeEventRegistrations,
  useRealtimeVolunteerHours,
  useRealtimeCertificates,
} from "@/hooks/useRealtime";
import {
  firestorePlatformConfig,
  firestoreAnnouncements,
  firestoreAuditLogs,
} from "@/lib/firestoreService";
import Link from "next/link";
import {
  Globe,
  Megaphone,
  BarChart3,
  CheckCircle2,
  Plus,
  Trash2,
  Download,
  Calendar,
  Users,
} from "lucide-react";

export default function AdminWebsiteManagementPage() {
  const { user } = useAuth();
  const { homepageConfig } = useRealtimePlatformConfig();
  const { announcements } = useRealtimeAnnouncements();
  const { events } = useRealtimeCampaigns();
  const { users } = useRealtimeUsers({ enabled: true });
  const { ngos } = useRealtimeNgos();
  const { registrations } = useRealtimeEventRegistrations({ all: true });
  const { totalVerifiedHours } = useRealtimeVolunteerHours(undefined, { all: true });
  const { certificates } = useRealtimeCertificates(undefined, undefined, true);

  const [tab, setTab] = useState("homepage");
  const [cms, setCms] = useState(homepageConfig);
  const [annForm, setAnnForm] = useState({
    title: "",
    message: "",
    type: "info",
    targetRole: "all",
  });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    setCms(homepageConfig);
  }, [homepageConfig]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleSaveHomepage = async (e) => {
    e.preventDefault();
    await firestorePlatformConfig.saveDoc("homepage", cms);
    await firestoreAuditLogs.log({
      actorId: user?.uid,
      actorName: user?.displayName,
      actorRole: "admin",
      action: "HOMEPAGE_CMS_UPDATED",
      targetType: "platform_config",
      targetId: "homepage",
      targetName: "Homepage Content",
    });
    showToast("Homepage content saved to Cloud Firestore!");
  };

  const handleAddAnnouncement = async (e) => {
    e.preventDefault();
    if (!annForm.title.trim()) return;
    await firestoreAnnouncements.save({
      ...annForm,
      createdBy: user?.displayName || "Admin",
      isActive: true,
    });
    await firestoreAuditLogs.log({
      actorId: user?.uid,
      actorName: user?.displayName,
      actorRole: "admin",
      action: "ANNOUNCEMENT_CREATED",
      targetType: "announcement",
      targetName: annForm.title,
      details: `Target: ${annForm.targetRole}`,
    });
    setAnnForm({ title: "", message: "", type: "info", targetRole: "all" });
    showToast("Platform announcement published!");
  };

  const handleToggleAnnouncement = async (ann) => {
    await firestoreAnnouncements.save({ ...ann, isActive: !ann.isActive });
    showToast(`Announcement "${ann.title}" ${ann.isActive ? "paused" : "activated"}.`);
  };

  const handleDeleteAnnouncement = async (ann) => {
    await firestoreAnnouncements.delete(ann.id);
    await firestoreAuditLogs.log({
      actorId: user?.uid,
      actorName: user?.displayName,
      actorRole: "admin",
      action: "ANNOUNCEMENT_DELETED",
      targetType: "announcement",
      targetId: ann.id,
      targetName: ann.title,
    });
    showToast(`Announcement "${ann.title}" deleted.`);
  };

  const exportPlatformReportJSON = () => {
    const report = {
      generatedAt: new Date().toISOString(),
      summary: {
        totalUsers: users.length,
        totalVolunteers: users.filter((u) => u.role === "volunteer").length,
        totalNgos: ngos.length,
        verifiedNgos: ngos.filter((n) => n.status === "verified").length,
        totalEvents: events.length,
        totalRegistrations: registrations.length,
        totalVerifiedHours,
        totalCertificates: certificates.length,
      },
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ImpactBridge_Platform_Report_${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Website Management &amp; Platform Reports
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Configure homepage content, manage opportunities, publish platform-wide announcements, and export reports.
        </p>
      </div>

      {toast && (
        <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-indigo-600" />
          <span>{toast}</span>
        </div>
      )}

      <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-subtle flex flex-wrap gap-1.5">
        <button
          onClick={() => setTab("homepage")}
          className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
            tab === "homepage" ? "bg-primary text-white" : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <Globe className="w-4 h-4" /> Homepage Content
        </button>
        <button
          onClick={() => setTab("announcements")}
          className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
            tab === "announcements" ? "bg-primary text-white" : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <Megaphone className="w-4 h-4" /> Announcements ({announcements.length})
        </button>
        <button
          onClick={() => setTab("reports")}
          className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
            tab === "reports" ? "bg-primary text-white" : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <BarChart3 className="w-4 h-4" /> Reports &amp; Opportunities
        </button>
      </div>

      {tab === "homepage" && (
        <form
          onSubmit={handleSaveHomepage}
          className="bg-white rounded-2xl p-6 border border-slate-200 shadow-subtle space-y-4 text-xs"
        >
          <h3 className="text-base font-bold text-slate-900">Homepage Hero &amp; Sections CMS</h3>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Hero Badge Text</label>
            <input
              type="text"
              value={cms.heroBadge || ""}
              onChange={(e) => setCms({ ...cms, heroBadge: e.target.value })}
              className="w-full p-2.5 border border-slate-200 rounded-xl"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Hero Title Prefix</label>
              <input
                type="text"
                value={cms.heroTitlePrefix || ""}
                onChange={(e) => setCms({ ...cms, heroTitlePrefix: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Hero Title Highlight</label>
              <input
                type="text"
                value={cms.heroTitleHighlight || ""}
                onChange={(e) => setCms({ ...cms, heroTitleHighlight: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Hero Subtitle</label>
            <textarea
              rows={3}
              value={cms.heroSubtitle || ""}
              onChange={(e) => setCms({ ...cms, heroSubtitle: e.target.value })}
              className="w-full p-2.5 border border-slate-200 rounded-xl"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Primary CTA Button</label>
              <input
                type="text"
                value={cms.primaryCtaText || ""}
                onChange={(e) => setCms({ ...cms, primaryCtaText: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Secondary CTA Button</label>
              <input
                type="text"
                value={cms.secondaryCtaText || ""}
                onChange={(e) => setCms({ ...cms, secondaryCtaText: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-6 pt-2">
            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={cms.showPlatformStats !== false}
                onChange={(e) => setCms({ ...cms, showPlatformStats: e.target.checked })}
              />
              Show Platform Impact Stats Banner
            </label>
            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={cms.showTestimonials !== false}
                onChange={(e) => setCms({ ...cms, showTestimonials: e.target.checked })}
              />
              Show Testimonials Section
            </label>
          </div>
          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold"
            >
              Save Homepage Content
            </button>
          </div>
        </form>
      )}

      {tab === "announcements" && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddAnnouncement}
            className="bg-white rounded-2xl p-6 border border-slate-200 shadow-subtle space-y-4 text-xs"
          >
            <h3 className="text-base font-bold text-slate-900">Publish Platform Announcement</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-1">
                <label className="block font-semibold text-slate-700 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={annForm.title}
                  onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                  placeholder="e.g. Earth Day Drive Week"
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Type</label>
                <select
                  value={annForm.type}
                  onChange={(e) => setAnnForm({ ...annForm, type: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="info">Info</option>
                  <option value="success">Success</option>
                  <option value="warning">Warning / Alert</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Audience</label>
                <select
                  value={annForm.targetRole}
                  onChange={(e) => setAnnForm({ ...annForm, targetRole: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="all">All Users</option>
                  <option value="volunteer">Volunteers Only</option>
                  <option value="ngo">NGOs Only</option>
                  <option value="admin">Admins Only</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Message</label>
              <textarea
                rows={2}
                required
                value={annForm.message}
                onChange={(e) => setAnnForm({ ...annForm, message: e.target.value })}
                placeholder="Write the announcement message displayed in user dashboards..."
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Publish Announcement
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle divide-y divide-slate-100">
            {announcements.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-400">
                No announcements published yet.
              </div>
            ) : (
              announcements.map((a) => (
                <div key={a.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{a.title}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-800 uppercase">
                        {a.targetRole}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          a.isActive !== false ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {a.isActive !== false ? "ACTIVE" : "PAUSED"}
                      </span>
                    </div>
                    <p className="text-slate-600 mt-1">{a.message}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleToggleAnnouncement(a)}
                      className="px-3 py-1.5 border border-slate-200 rounded-lg font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {a.isActive !== false ? "Pause" : "Activate"}
                    </button>
                    <button
                      onClick={() => handleDeleteAnnouncement(a)}
                      className="p-1.5 border border-slate-200 text-rose-600 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "reports" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Platform-Wide Summary Report</h3>
              <p className="text-xs text-slate-500">
                Real-time aggregate metrics across all Firestore collections.
              </p>
            </div>
            <button
              onClick={exportPlatformReportJSON}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" /> Export Report (JSON)
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-subtle space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary" /> Opportunities Quick Links
                </h4>
                <Link href="/dashboard/admin/events" className="text-xs font-semibold text-primary hover:underline">
                  Manage All Events →
                </Link>
              </div>
              <p className="text-xs text-slate-600">
                {events.length} total opportunities published across {ngos.length} NGOs.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-subtle space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-accent" /> Users &amp; Roles Governance
                </h4>
                <Link href="/dashboard/admin/users" className="text-xs font-semibold text-primary hover:underline">
                  Manage Users &amp; Roles →
                </Link>
              </div>
              <p className="text-xs text-slate-600">
                {users.filter((u) => u.role === "volunteer").length} volunteers,{" "}
                {users.filter((u) => u.role === "ngo").length} NGO accounts,{" "}
                {users.filter((u) => u.role === "admin").length} admins.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
