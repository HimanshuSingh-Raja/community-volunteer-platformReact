"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import {
  Clock,
  Calendar,
  Award,
  CheckCircle,
  ArrowRight,
  Sparkles,
  Download,
  FileCheck2,
  Loader2,
  AlertCircle,
  ExternalLink,
  Compass,
  UserCheck,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from "recharts";
import { downloadCertificateAsPDF } from "@/lib/pdfGenerator";
import { firestoreCertificateApplications } from "@/lib/firestoreService";
import AnnouncementBanner from "@/components/common/AnnouncementBanner";
import {
  useRealtimeVolunteerHours,
  useRealtimeCertificates,
  useRealtimeEventRegistrations,
  useRealtimeCertificateApplications,
  useRealtimeAttendance,
  useRealtimeCampaigns,
} from "@/hooks/useRealtime";

export default function VolunteerDashboardOverview() {
  const { user } = useAuth();
  const { registrations, loading: regsLoading } = useRealtimeEventRegistrations({
    volunteerId: user?.uid,
  });
  const { certificateApplications, loading: appsLoading } = useRealtimeCertificateApplications({
    volunteerId: user?.uid,
  });
  const { totalVerifiedHours, monthlyData } = useRealtimeVolunteerHours(user?.uid);
  const { certificates, loading: certsLoading } = useRealtimeCertificates(user?.uid);
  const { attendance } = useRealtimeAttendance(undefined, user?.uid);
  const { events } = useRealtimeCampaigns();

  const [applyingEventId, setApplyingEventId] = useState(null);
  const [downloadingCertId, setDownloadingCertId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const acceptedEvents = useMemo(
    () => registrations.filter((r) => r.status === "Approved" || r.status === "Completed"),
    [registrations]
  );

  const availableOpportunities = useMemo(() => {
    const joinedIds = new Set(registrations.map((r) => r.eventId));
    return events
      .filter(
        (e) =>
          (e.approvalStatus || "approved") === "approved" &&
          e.status !== "completed" &&
          e.status !== "cancelled" &&
          !joinedIds.has(e.id)
      )
      .slice(0, 3);
  }, [events, registrations]);

  if (!user) return null;

  const approvedCount = acceptedEvents.length;
  const pendingCount = registrations.filter((r) => r.status === "Pending").length;
  const activeCertificates = certificates.filter((c) => c.status !== "Revoked");

  const handleApplyForCertificate = async (reg) => {
    setApplyingEventId(reg.eventId);
    setFeedback(null);

    const res = await firestoreCertificateApplications.apply({
      volunteerId: user.uid,
      volunteerName: user.displayName || user.fullName || user.email,
      email: user.email,
      eventId: reg.eventId,
      eventName: reg.eventName,
      registrationId: reg.registrationId || reg.id,
    });

    setApplyingEventId(null);
    setFeedback({
      type: res.success ? "success" : "error",
      message: res.message,
    });
  };

  const handleDownloadPDF = async (cert) => {
    setDownloadingCertId(cert.id);
    try {
      await downloadCertificateAsPDF(cert);
    } catch (err) {
      console.error("Download PDF error:", err);
      setFeedback({
        type: "error",
        message: "Failed to download certificate PDF. Please try again.",
      });
    } finally {
      setDownloadingCertId(null);
    }
  };

  const pendingOrRejectedApps = certificateApplications.filter(
    (app) => app.status !== "Issued"
  );

  return (
    <div className="space-y-7">
      <AnnouncementBanner role="volunteer" />

      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-primary to-indigo-800 rounded-3xl p-6 sm:p-8 text-white shadow-elevated flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-indigo-200 text-xs font-semibold backdrop-blur">
            <Sparkles className="w-3.5 h-3.5 text-teal-300" />
            Volunteer Impact Portal
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user.displayName}!
          </h1>
          <p className="text-xs sm:text-sm text-indigo-100 max-w-xl">
            Explore opportunities, monitor application status, view verified volunteering hours &amp; attendance history, and download official PDF certificates.
          </p>
        </div>

        <Link
          href="/opportunities"
          className="px-5 py-3 bg-accent hover:bg-accent-hover text-white rounded-xl text-xs font-bold shadow-md flex items-center justify-center gap-1.5 shrink-0"
        >
          Explore Opportunities <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-[11px] font-bold underline shrink-0">
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Completed Hours
            </span>
            <Clock className="w-5 h-5 text-accent" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-extrabold text-slate-900">{totalVerifiedHours}</span>
            <span className="text-xs text-slate-500 ml-1.5">Verified hrs</span>
          </div>
          <Link href="/dashboard/volunteer/history" className="mt-2 text-[11px] text-primary font-semibold hover:underline">
            Attendance History →
          </Link>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Registrations
            </span>
            <Calendar className="w-5 h-5 text-primary" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-extrabold text-slate-900">{registrations.length}</span>
            <span className="text-xs text-slate-500 ml-1.5">Total</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">{pendingCount} pending review</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Accepted Events
            </span>
            <CheckCircle className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-extrabold text-slate-900">{approvedCount}</span>
            <span className="text-xs text-slate-500 ml-1.5">Approved</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-500">{attendance.length} attendance logs</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-subtle flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              My Certificates
            </span>
            <Award className="w-5 h-5 text-purple-600" />
          </div>
          <div className="mt-4">
            <span className="text-3xl font-extrabold text-slate-900">{activeCertificates.length}</span>
            <span className="text-xs text-slate-500 ml-1.5">Issued</span>
          </div>
          <Link href="/dashboard/volunteer/certificates" className="mt-2 text-[11px] text-primary font-semibold hover:underline">
            View Certificates →
          </Link>
        </div>
      </div>

      {/* Progress Chart & Latest Credential */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Verified Volunteering Hours</h3>
              <p className="text-xs text-slate-500">Read-only verified hours approved by host NGOs</p>
            </div>
            <span className="text-xs font-bold text-primary bg-indigo-50 px-2.5 py-1 rounded-lg">
              Total: {totalVerifiedHours} hrs
            </span>
          </div>

          <div className="h-64 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
                <Tooltip
                  cursor={{ fill: "#f8fafc" }}
                  contentStyle={{
                    backgroundColor: "#4338CA",
                    color: "#fff",
                    borderRadius: "8px",
                    fontSize: "12px",
                    border: "none",
                  }}
                  itemStyle={{ color: "#fff" }}
                  formatter={(value) => [`${value} Verified Hours`, "Hours"]}
                />
                <Bar dataKey="hours" radius={[6, 6, 0, 0]}>
                  {monthlyData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={index === monthlyData.length - 1 ? "#4338CA" : "#6366F1"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-subtle space-y-4 flex flex-col justify-between">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Latest Credential</h3>
              <Award className="w-5 h-5 text-accent" />
            </div>
            <p className="text-xs text-slate-500">Official verified certificate</p>
          </div>

          {certsLoading ? (
            <div className="py-10 flex items-center justify-center">
              <Loader2 className="w-6 h-6 text-primary animate-spin" />
            </div>
          ) : activeCertificates.length > 0 ? (
            <div className="p-4 bg-indigo-50/60 rounded-xl border border-indigo-200 space-y-3">
              <span className="text-[10px] font-mono text-indigo-800 bg-white px-2 py-0.5 rounded border border-indigo-200">
                {activeCertificates[0].id}
              </span>
              <h4 className="text-sm font-bold text-slate-900 leading-snug">
                {activeCertificates[0].certificateName ||
                  activeCertificates[0].eventName ||
                  activeCertificates[0].activityName}
              </h4>
              <p className="text-xs text-slate-600">
                NGO: <strong className="text-slate-800">{activeCertificates[0].ngoName}</strong>
              </p>
              <div className="text-[11px] text-primary font-semibold">
                {activeCertificates[0].totalVerifiedHours} Hours · Issued{" "}
                {new Date(activeCertificates[0].issueDate || activeCertificates[0].issuedAt).toLocaleDateString()}
              </div>

              <button
                onClick={() => handleDownloadPDF(activeCertificates[0])}
                disabled={downloadingCertId === activeCertificates[0].id}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-semibold disabled:opacity-50"
              >
                {downloadingCertId === activeCertificates[0].id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                Download PDF
              </button>
            </div>
          ) : (
            <div className="text-center py-8 text-xs text-slate-400">
              No certificates issued yet. Complete an accepted event with verified hours to earn yours!
            </div>
          )}

          <Link
            href="/dashboard/volunteer/certificates"
            className="text-center text-xs font-semibold text-primary hover:underline"
          >
            Open My Certificates ({activeCertificates.length}) →
          </Link>
        </div>
      </div>

      {/* Accepted Events & Available Opportunities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-600" /> Accepted Events ({acceptedEvents.length})
            </h3>
            <Link href="/dashboard/volunteer/history" className="text-xs font-semibold text-primary hover:underline">
              Attendance Log →
            </Link>
          </div>
          {acceptedEvents.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Once an NGO or Admin accepts your registration, your accepted events appear here.
            </p>
          ) : (
            <div className="space-y-3">
              {acceptedEvents.slice(0, 4).map((ev) => (
                <Link
                  key={ev.id}
                  href={`/opportunities/${ev.eventId}`}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-primary flex items-center justify-between transition-colors"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">{ev.eventName}</div>
                    <div className="text-[11px] text-slate-500">
                      {ev.ngoName} {ev.eventDate ? `· ${ev.eventDate}` : ""}
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    {ev.status === "Approved" ? "Accepted" : ev.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Compass className="w-4 h-4 text-primary" /> Available Opportunities
            </h3>
            <Link href="/opportunities" className="text-xs font-semibold text-primary hover:underline">
              Browse All →
            </Link>
          </div>
          {availableOpportunities.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Check the full directory for upcoming drives.
            </p>
          ) : (
            <div className="space-y-3">
              {availableOpportunities.map((ev) => (
                <Link
                  key={ev.id}
                  href={`/opportunities/${ev.id}`}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-primary flex items-center justify-between transition-colors"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">{ev.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {ev.ngoName} · {ev.date} · {ev.durationHours} hrs
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-indigo-50 text-primary">
                    View &amp; Apply
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* My Event Registrations & Application Status Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              My Event Registrations &amp; Application Status
            </h3>
            <p className="text-xs text-slate-500">
              Live application status from NGO &amp; Admin review, plus certificate eligibility.
            </p>
          </div>
          <Link href="/opportunities" className="text-xs font-semibold text-primary hover:underline">
            Browse More Events →
          </Link>
        </div>

        {regsLoading ? (
          <div className="p-12 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span>Loading your event registrations...</span>
          </div>
        ) : registrations.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs space-y-2">
            <p>You have not registered for any events yet.</p>
            <Link href="/opportunities" className="inline-block text-primary font-semibold hover:underline">
              Browse upcoming drives
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-6">Event Name</th>
                  <th className="py-3 px-6">Registration Date</th>
                  <th className="py-3 px-6">Application Status</th>
                  <th className="py-3 px-6">Certificate Status</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registrations.map((reg) => {
                  const certApp = certificateApplications.find((a) => a.eventId === reg.eventId);
                  const issuedCert = activeCertificates.find((c) => c.eventId === reg.eventId);

                  return (
                    <tr key={reg.id} className="hover:bg-slate-50/60">
                      <td className="py-4 px-6">
                        <Link
                          href={`/opportunities/${reg.eventId}`}
                          className="font-semibold text-slate-900 hover:text-primary"
                        >
                          {reg.eventName}
                        </Link>
                        {reg.ngoName && <div className="text-[11px] text-slate-400">{reg.ngoName}</div>}
                      </td>
                      <td className="py-4 px-6 text-slate-600 font-medium">
                        {reg.registrationDate ? new Date(reg.registrationDate).toLocaleDateString() : "—"}
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            reg.status === "Completed"
                              ? "bg-purple-100 text-purple-800"
                              : reg.status === "Approved"
                              ? "bg-emerald-100 text-emerald-800"
                              : reg.status === "Rejected"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {reg.status === "Approved" ? "Accepted" : reg.status}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        {issuedCert || certApp?.status === "Issued" ? (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800">
                            Issued
                          </span>
                        ) : certApp ? (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                            {certApp.status}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            {reg.status === "Approved" || reg.status === "Completed"
                              ? "Eligible"
                              : "Requires acceptance"}
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right">
                        {issuedCert ? (
                          <button
                            onClick={() => handleDownloadPDF(issuedCert)}
                            disabled={downloadingCertId === issuedCert.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-semibold"
                          >
                            <Download className="w-3.5 h-3.5" /> Download PDF
                          </button>
                        ) : (reg.status === "Approved" || reg.status === "Completed") && !certApp ? (
                          <button
                            onClick={() => handleApplyForCertificate(reg)}
                            disabled={applyingEventId === reg.eventId}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-accent hover:bg-accent-hover text-white rounded-lg text-xs font-semibold disabled:opacity-50"
                          >
                            {applyingEventId === reg.eventId ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <FileCheck2 className="w-3.5 h-3.5" />
                            )}
                            Request Certificate
                          </button>
                        ) : certApp ? (
                          <span className="text-[11px] font-medium text-slate-500">
                            Request {certApp.status}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            {reg.status === "Rejected" ? "Not eligible" : "Awaiting review"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* My Certificates Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-accent" /> My Certificates
            </h3>
            <p className="text-xs text-slate-500">Issued digital credentials ready for PDF download</p>
          </div>
          <Link href="/dashboard/volunteer/certificates" className="text-xs font-semibold text-primary hover:underline">
            Full Gallery →
          </Link>
        </div>

        <div className="p-6 space-y-6">
          {certsLoading || appsLoading ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
              <span>Loading certificates...</span>
            </div>
          ) : activeCertificates.length === 0 && pendingOrRejectedApps.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No certificates issued yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeCertificates.map((cert) => (
                <div
                  key={cert.id}
                  className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono bg-white border border-slate-200 text-indigo-800 px-2 py-0.5 rounded">
                        {cert.id}
                      </span>
                      <span className="text-[11px] font-bold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">
                        {cert.status || "Issued"}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {cert.certificateName || cert.eventName || cert.activityName}
                    </h4>
                    <p className="text-xs text-slate-600">
                      Event: <strong>{cert.eventName || cert.activityName}</strong> ({cert.totalVerifiedHours} hrs)
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70">
                    <button
                      onClick={() => handleDownloadPDF(cert)}
                      disabled={downloadingCertId === cert.id}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" /> Download PDF
                    </button>
                    <Link
                      href={`/verify-certificate/${cert.id}`}
                      target="_blank"
                      className="p-2 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 rounded-xl"
                      title="Verify Certificate"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
