"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  useRealtimeCertificateApplications,
  useRealtimeCertificates,
  useRealtimeEventRegistrations,
  useRealtimeCampaigns,
  useRealtimeUsers,
} from "@/hooks/useRealtime";
import {
  firestoreCertificateApplications,
  firestoreCertificates,
  firestoreAuditLogs,
  uploadCertificateFile,
  issueCertificateRecord,
} from "@/lib/firestoreService";
import { downloadCertificateAsPDF } from "@/lib/pdfGenerator";
import Pagination from "@/components/common/Pagination";
import Link from "next/link";
import {
  Award,
  Check,
  X,
  Upload,
  Plus,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Download,
  ExternalLink,
  Search,
  FileText,
  Ban,
  History,
  ShieldCheck,
} from "lucide-react";

const PAGE_SIZE = 8;

export default function CertificateManagementPanel() {
  const { user } = useAuth();
  const {
    certificateApplications,
    loading: appsLoading,
    error: appsError,
  } = useRealtimeCertificateApplications({ all: true });
  const { certificates, loading: certsLoading } = useRealtimeCertificates(undefined, undefined, true);
  const { registrations } = useRealtimeEventRegistrations({ all: true });
  const { events } = useRealtimeCampaigns();
  const { users } = useRealtimeUsers({ enabled: true });

  const [statusFilter, setStatusFilter] = useState("All");
  const [certStatusFilter, setCertStatusFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [certPage, setCertPage] = useState(1);
  const [processingId, setProcessingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [manualVolunteerId, setManualVolunteerId] = useState("");
  const [manualEventId, setManualEventId] = useState("");
  const [certificateName, setCertificateName] = useState("");
  const [verifiedHours, setVerifiedHours] = useState(4);
  const [completionDate, setCompletionDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [remarks, setRemarks] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [issuing, setIssuing] = useState(false);
  const [modalError, setModalError] = useState(null);

  const [revokeTarget, setRevokeTarget] = useState(null);
  const [revokeReason, setRevokeReason] = useState("");
  const [historyCert, setHistoryCert] = useState(null);

  const volunteers = useMemo(() => {
    const map = new Map();
    users
      .filter((u) => u.role === "volunteer")
      .forEach((u) => map.set(u.uid, u));
    registrations.forEach((r) => {
      if (r.volunteerId && !map.has(r.volunteerId)) {
        map.set(r.volunteerId, {
          uid: r.volunteerId,
          displayName: r.volunteerName,
          email: r.email,
        });
      }
    });
    return Array.from(map.values());
  }, [users, registrations]);

  const filteredApps = useMemo(() => {
    return certificateApplications.filter((app) => {
      const matchStatus =
        statusFilter === "All" || app.status.toLowerCase() === statusFilter.toLowerCase();
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        q === "" ||
        (app.volunteerName || "").toLowerCase().includes(q) ||
        (app.email || "").toLowerCase().includes(q) ||
        (app.eventName || "").toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [certificateApplications, statusFilter, searchQuery]);

  const filteredCertificates = useMemo(() => {
    return certificates.filter((c) => {
      const matchStatus =
        certStatusFilter === "All" ||
        (c.status || "Issued").toLowerCase() === certStatusFilter.toLowerCase();
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        q === "" ||
        (c.id || "").toLowerCase().includes(q) ||
        (c.volunteerName || "").toLowerCase().includes(q) ||
        (c.eventName || c.activityName || "").toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [certificates, certStatusFilter, searchQuery]);

  const paginatedCerts = useMemo(() => {
    const start = (certPage - 1) * PAGE_SIZE;
    return filteredCertificates.slice(start, start + PAGE_SIZE);
  }, [filteredCertificates, certPage]);

  const handleRequestAction = async (app, nextStatus) => {
    setProcessingId(app.id);
    setFeedback(null);

    const res = await firestoreCertificateApplications.updateStatus(
      app.applicationId || app.id,
      nextStatus,
      nextStatus === "Rejected" ? "Rejected by administrator." : "Approved for certificate issuance.",
      user?.displayName || "Admin"
    );

    await firestoreAuditLogs.log({
      actorId: user?.uid,
      actorName: user?.displayName,
      actorRole: "admin",
      action: `CERT_REQUEST_${nextStatus.toUpperCase()}`,
      targetType: "certificateApplication",
      targetId: app.id,
      targetName: `${app.volunteerName} - ${app.eventName}`,
    });

    setProcessingId(null);
    setFeedback({
      type: res.success ? "success" : "error",
      message: res.message,
    });
  };

  const openIssueModalFromRequest = (app) => {
    const ev = events.find((e) => e.id === app.eventId);
    setSelectedApplication(app);
    setManualVolunteerId(app.volunteerId);
    setManualEventId(app.eventId);
    setCertificateName(`Certificate of Excellence - ${app.eventName}`);
    setVerifiedHours(ev?.durationHours || 4);
    setCompletionDate(ev?.date || new Date().toISOString().split("T")[0]);
    setRemarks("");
    setSelectedFile(null);
    setModalError(null);
    setIssueModalOpen(true);
  };

  const openManualIssueModal = () => {
    setSelectedApplication(null);
    const defaultVol = volunteers[0];
    const defaultEv = events[0];
    setManualVolunteerId(defaultVol?.uid || "");
    setManualEventId(defaultEv?.id || "");
    setCertificateName(
      defaultEv ? `Certificate of Excellence - ${defaultEv.title}` : "Certificate of Excellence"
    );
    setVerifiedHours(defaultEv?.durationHours || 4);
    setCompletionDate(defaultEv?.date || new Date().toISOString().split("T")[0]);
    setRemarks("");
    setSelectedFile(null);
    setModalError(null);
    setIssueModalOpen(true);
  };

  const handleEventSelectChange = (evId) => {
    setManualEventId(evId);
    const ev = events.find((e) => e.id === evId);
    if (ev) {
      setCertificateName(`Certificate of Excellence - ${ev.title}`);
      setVerifiedHours(ev.durationHours || 4);
      if (ev.date) setCompletionDate(ev.date);
    }
  };

  const handleIssueSubmit = async (e) => {
    e.preventDefault();
    setModalError(null);

    const targetVol = selectedApplication
      ? {
          uid: selectedApplication.volunteerId,
          displayName: selectedApplication.volunteerName,
          email: selectedApplication.email,
        }
      : volunteers.find((v) => v.uid === manualVolunteerId);

    const targetEv = selectedApplication
      ? events.find((ev) => ev.id === selectedApplication.eventId) || {
          id: selectedApplication.eventId,
          title: selectedApplication.eventName,
          ngoId: "",
          ngoName: "ImpactBridge Partner NGO",
        }
      : events.find((ev) => ev.id === manualEventId);

    if (!targetVol || !targetEv) {
      setModalError("Please select both a valid volunteer and event.");
      return;
    }

    if (!certificateName.trim()) {
      setModalError("Please enter a certificate name.");
      return;
    }

    setIssuing(true);
    try {
      let uploadedFileMeta = { fileUrl: "", fileName: "", fileType: "" };
      if (selectedFile) {
        uploadedFileMeta = await uploadCertificateFile(
          selectedFile,
          targetVol.uid,
          targetEv.id
        );
      }

      const res = await issueCertificateRecord({
        certificateName: certificateName.trim(),
        volunteerId: targetVol.uid,
        volunteerName: targetVol.displayName || targetVol.fullName || targetVol.email,
        email: targetVol.email,
        eventId: targetEv.id,
        eventName: targetEv.title,
        ngoId: targetEv.ngoId || "",
        ngoName: targetEv.ngoName || "ImpactBridge Partner NGO",
        registrationId: selectedApplication?.registrationId || `${targetEv.id}__${targetVol.uid}`,
        applicationId:
          selectedApplication?.applicationId ||
          selectedApplication?.id ||
          `${targetEv.id}__${targetVol.uid}`,
        totalVerifiedHours: Number(verifiedHours) || 0,
        completionDate,
        fileUrl: uploadedFileMeta.fileUrl,
        fileName: uploadedFileMeta.fileName,
        fileType: uploadedFileMeta.fileType,
        remarks: remarks.trim(),
        issuedBy: user?.displayName || "Platform Admin",
      });

      if (!res.success) {
        setModalError(res.message);
        setIssuing(false);
        return;
      }

      await firestoreAuditLogs.log({
        actorId: user?.uid,
        actorName: user?.displayName,
        actorRole: "admin",
        action: "CERTIFICATE_ISSUED",
        targetType: "certificate",
        targetId: res.certificate?.id,
        targetName: `${targetVol.displayName} - ${targetEv.title}`,
        details: `${verifiedHours} hours verified`,
      });

      setIssuing(false);
      setIssueModalOpen(false);
      setFeedback({ type: "success", message: res.message });
    } catch (err) {
      console.error("Issue certificate error:", err);
      setModalError(err?.message || "Failed to upload file or issue certificate.");
      setIssuing(false);
    }
  };

  const handleConfirmRevoke = async (e) => {
    e.preventDefault();
    if (!revokeTarget) return;
    const res = await firestoreCertificates.revoke(
      revokeTarget.id,
      revokeReason.trim() || "Revoked by Administrator.",
      user?.displayName || "Platform Admin"
    );
    if (res.success) {
      await firestoreAuditLogs.log({
        actorId: user?.uid,
        actorName: user?.displayName,
        actorRole: "admin",
        action: "CERTIFICATE_REVOKED",
        targetType: "certificate",
        targetId: revokeTarget.id,
        targetName: revokeTarget.volunteerName,
        details: revokeReason.trim() || "Invalid certificate revoked",
      });
    }
    setFeedback({ type: res.success ? "success" : "error", message: res.message });
    setRevokeTarget(null);
    setRevokeReason("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Certificate Applications, Issuance &amp; Revocation
          </h2>
          <p className="text-xs text-slate-500">
            Review requests, generate/upload PDF certificates, verify authenticity, revoke invalid credentials, and inspect history.
          </p>
        </div>

        <button
          onClick={openManualIssueModal}
          className="px-4 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold shadow-sm inline-flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" /> Create &amp; Issue Certificate
        </button>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center justify-between gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-[11px] font-bold underline">
            Dismiss
          </button>
        </div>
      )}

      {appsError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{appsError}</span>
        </div>
      )}

      {/* Search & Filter */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-subtle flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCertPage(1);
            }}
            placeholder="Search by ID, volunteer, email, or event..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full sm:w-52 py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
        >
          <option value="All">All Requests ({certificateApplications.length})</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Issued">Issued</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      {/* Certificate Applications Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">
            Certificate Applications ({filteredApps.length})
          </h3>
        </div>

        {appsLoading ? (
          <div className="p-12 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span>Loading certificate applications...</span>
          </div>
        ) : filteredApps.length === 0 ? (
          <div className="p-10 text-center text-slate-400 text-xs">
            No certificate applications matched your filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-5">Volunteer Details</th>
                  <th className="py-3 px-5">Event Details</th>
                  <th className="py-3 px-5">Application Date</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredApps.map((app) => {
                  const isBusy = processingId === app.id;
                  return (
                    <tr key={app.id} className="hover:bg-slate-50/60">
                      <td className="py-4 px-5">
                        <div className="font-bold text-slate-900">{app.volunteerName}</div>
                        <div className="text-[11px] text-slate-500">{app.email}</div>
                      </td>
                      <td className="py-4 px-5 font-semibold text-slate-800">{app.eventName}</td>
                      <td className="py-4 px-5 text-slate-600">
                        {app.applicationDate ? new Date(app.applicationDate).toLocaleDateString() : "—"}
                      </td>
                      <td className="py-4 px-5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            app.status === "Issued"
                              ? "bg-indigo-100 text-indigo-800"
                              : app.status === "Approved"
                              ? "bg-emerald-100 text-emerald-800"
                              : app.status === "Rejected"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {app.status}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {app.status === "Pending" && (
                            <>
                              <button
                                onClick={() => handleRequestAction(app, "Approved")}
                                disabled={isBusy}
                                className="px-2.5 py-1.5 border border-emerald-300 bg-emerald-50 text-emerald-800 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5" /> Approve
                              </button>
                              <button
                                onClick={() => handleRequestAction(app, "Rejected")}
                                disabled={isBusy}
                                className="px-2.5 py-1.5 border border-slate-200 text-rose-600 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                              >
                                <X className="w-3.5 h-3.5" /> Reject
                              </button>
                            </>
                          )}
                          {app.status !== "Issued" && app.status !== "Rejected" && (
                            <button
                              onClick={() => openIssueModalFromRequest(app)}
                              className="px-3 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <Upload className="w-3.5 h-3.5" /> Issue / Upload
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Issued Certificates Ledger */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Generated Certificates Registry ({filteredCertificates.length})
            </h3>
            <p className="text-xs text-slate-500">
              Download PDFs, verify authenticity, inspect certificate history, or revoke invalid certificates.
            </p>
          </div>
          <select
            value={certStatusFilter}
            onChange={(e) => {
              setCertStatusFilter(e.target.value);
              setCertPage(1);
            }}
            className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
          >
            <option value="All">All Statuses</option>
            <option value="Issued">Active / Issued</option>
            <option value="Revoked">Revoked</option>
          </select>
        </div>

        {certsLoading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span>Loading issued certificates...</span>
          </div>
        ) : filteredCertificates.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            No certificates found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-5">Certificate ID</th>
                  <th className="py-3 px-5">Event &amp; NGO</th>
                  <th className="py-3 px-5">Volunteer</th>
                  <th className="py-3 px-5">Hours</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedCerts.map((cert) => {
                  const isRevoked = cert.status === "Revoked";
                  return (
                    <tr key={cert.id} className="hover:bg-slate-50/60">
                      <td className="py-4 px-5 font-mono text-[11px] font-bold text-indigo-800">
                        {cert.id}
                      </td>
                      <td className="py-4 px-5">
                        <div className="font-bold text-slate-900">
                          {cert.certificateName || cert.eventName || cert.activityName}
                        </div>
                        <div className="text-[11px] text-slate-500">{cert.ngoName}</div>
                      </td>
                      <td className="py-4 px-5">
                        <div className="font-semibold text-slate-800">{cert.volunteerName}</div>
                        <div className="text-[11px] text-slate-400">
                          {cert.email || cert.volunteerEmail}
                        </div>
                      </td>
                      <td className="py-4 px-5 font-bold text-slate-800">
                        {cert.totalVerifiedHours} hrs
                      </td>
                      <td className="py-4 px-5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isRevoked
                              ? "bg-rose-100 text-rose-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {cert.status || "Issued"}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => downloadCertificateAsPDF(cert)}
                            className="px-2.5 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                            title="Download PDF"
                          >
                            <Download className="w-3.5 h-3.5" /> PDF
                          </button>
                          <Link
                            href={`/verify-certificate/${cert.id}`}
                            target="_blank"
                            className="p-1.5 text-slate-600 hover:text-primary border border-slate-200 rounded-lg"
                            title="Verify Certificate"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            onClick={() => setHistoryCert(cert)}
                            className="p-1.5 text-slate-600 hover:text-primary border border-slate-200 rounded-lg"
                            title="Certificate History"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                          {!isRevoked && (
                            <button
                              onClick={() => setRevokeTarget(cert)}
                              className="px-2.5 py-1.5 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                              title="Revoke Invalid Certificate"
                            >
                              <Ban className="w-3.5 h-3.5" /> Revoke
                            </button>
                          )}
                          {(cert.fileUrl || cert.certificateUrl) && (
                            <a
                              href={cert.fileUrl || cert.certificateUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 text-slate-600 hover:text-primary border border-slate-200 rounded-lg"
                              title="Open Storage file"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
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
          currentPage={certPage}
          totalItems={filteredCertificates.length}
          pageSize={PAGE_SIZE}
          onPageChange={setCertPage}
        />
      </div>

      {/* Issue Certificate Modal */}
      {issueModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-accent" />
                <h3 className="text-base font-bold text-slate-900">
                  {selectedApplication
                    ? "Issue Certificate for Application"
                    : "Create & Issue Certificate"}
                </h3>
              </div>
              <button onClick={() => setIssueModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleIssueSubmit} className="space-y-4">
              {selectedApplication ? (
                <div className="p-3.5 bg-indigo-50/60 border border-indigo-200 rounded-xl text-xs space-y-1">
                  <div className="font-bold text-slate-900">
                    Volunteer: {selectedApplication.volunteerName} ({selectedApplication.email})
                  </div>
                  <div className="text-indigo-800 font-medium">
                    Event: {selectedApplication.eventName}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Select Volunteer *
                    </label>
                    <select
                      required
                      value={manualVolunteerId}
                      onChange={(e) => setManualVolunteerId(e.target.value)}
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    >
                      <option value="" disabled>Choose volunteer...</option>
                      {volunteers.map((v) => (
                        <option key={v.uid} value={v.uid}>
                          {v.displayName} ({v.email})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Select Event *
                    </label>
                    <select
                      required
                      value={manualEventId}
                      onChange={(e) => handleEventSelectChange(e.target.value)}
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    >
                      <option value="" disabled>Choose event...</option>
                      {events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Certificate Name *
                </label>
                <input
                  type="text"
                  required
                  value={certificateName}
                  onChange={(e) => setCertificateName(e.target.value)}
                  className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Verified Hours *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={verifiedHours}
                    onChange={(e) => setVerifiedHours(Number(e.target.value))}
                    className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Completion Date
                  </label>
                  <input
                    type="date"
                    value={completionDate}
                    onChange={(e) => setCompletionDate(e.target.value)}
                    className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Upload Certificate File (Optional PDF or Image)
                </label>
                <label className="flex flex-col items-center justify-center w-full p-4 border-2 border-dashed border-slate-300 hover:border-primary rounded-xl cursor-pointer bg-slate-50/70">
                  <Upload className="w-5 h-5 text-primary mb-1" />
                  <span className="text-xs font-semibold text-slate-700">
                    {selectedFile ? selectedFile.name : "Click to upload PDF, PNG, or JPG"}
                  </span>
                  <input
                    type="file"
                    accept="application/pdf,image/*"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
                {selectedFile && (
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg">
                    <span className="inline-flex items-center gap-1 truncate">
                      <FileText className="w-3.5 h-3.5 shrink-0" /> {selectedFile.name}
                    </span>
                    <button type="button" onClick={() => setSelectedFile(null)} className="text-rose-600 font-bold">
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Admin Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIssueModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={issuing}
                  className="px-5 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary-dark rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {issuing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {issuing ? "Issuing..." : "Issue Certificate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Revoke Certificate Modal */}
      {revokeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-rose-700">Revoke Certificate</h3>
              <button onClick={() => setRevokeTarget(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Revoking <strong>{revokeTarget.id}</strong> for <strong>{revokeTarget.volunteerName}</strong> will mark it as <strong>Revoked</strong> in public verification and audit logs.
            </p>
            <form onSubmit={handleConfirmRevoke} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Revocation Reason *</label>
                <textarea
                  rows={3}
                  required
                  value={revokeReason}
                  onChange={(e) => setRevokeReason(e.target.value)}
                  placeholder="e.g. Duplicate issuance or unverified hours discrepancy..."
                  className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRevokeTarget(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
                >
                  Confirm Revocation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Certificate History Modal */}
      {historyCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Certificate History</h3>
                <p className="text-xs font-mono text-indigo-700">{historyCert.id}</p>
              </div>
              <button onClick={() => setHistoryCert(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl">
                <div><strong>Recipient:</strong> {historyCert.volunteerName}</div>
                <div><strong>Event:</strong> {historyCert.eventName || historyCert.activityName}</div>
                <div><strong>Verification Code:</strong> <span className="font-mono">{historyCert.verificationCode}</span></div>
                <div><strong>Current Status:</strong> {historyCert.status || "Issued"}</div>
                {historyCert.revocationReason && (
                  <div className="text-rose-700 mt-1"><strong>Revocation Reason:</strong> {historyCert.revocationReason}</div>
                )}
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {(historyCert.history && historyCert.history.length > 0
                  ? historyCert.history
                  : [
                      {
                        action: "Issued",
                        timestamp: historyCert.issuedAt || historyCert.issueDate,
                        actor: historyCert.issuedBy || "Platform Admin",
                        notes: historyCert.remarks || "Certificate issued.",
                      },
                    ]
                ).map((entry, idx) => (
                  <div key={idx} className="p-3">
                    <div className="flex justify-between font-bold text-slate-800">
                      <span>{entry.action}</span>
                      <span className="text-[11px] font-normal text-slate-400">
                        {entry.timestamp ? new Date(entry.timestamp).toLocaleString() : ""}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">By {entry.actor} · {entry.notes}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
