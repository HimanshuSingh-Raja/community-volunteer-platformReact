"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  useRealtimeCertificates,
  useRealtimeAttendance,
  useRealtimeCampaigns,
} from "@/hooks/useRealtime";
import {
  issueCertificateRecord,
  firestoreAuditLogs,
} from "@/lib/firestoreService";
import {
  downloadCertificateAsPDF,
  getCertificatePDFBlob,
} from "@/lib/pdfGenerator";
import Pagination from "@/components/common/Pagination";
import Link from "next/link";
import {
  Award,
  Download,
  Plus,
  CheckCircle,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  X,
  Eye,
  Search,
  Loader2,
} from "lucide-react";

const PAGE_SIZE = 8;

export default function NgoCertificatesPage() {
  const { ngo, user } = useAuth();
  const currentNgoId = ngo?.id || user?.ngoId;
  const currentNgoName = ngo?.name || user?.displayName || "Partner NGO";
  const isNgoVerified = ngo?.status === "verified" || ngo?.status === "active";

  const { certificates } = useRealtimeCertificates(undefined, currentNgoId);
  const { attendance } = useRealtimeAttendance(currentNgoId);
  const { events } = useRealtimeCampaigns(currentNgoId);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [previewCert, setPreviewCert] = useState(null);
  const [selectedRecordId, setSelectedRecordId] = useState("");
  const [signatoryName, setSignatoryName] = useState(user?.displayName || "");
  const [signatoryTitle, setSignatoryTitle] = useState("Executive Director");
  const [issuing, setIssuing] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  const verifiedRecords = useMemo(() => {
    return attendance.filter(
      (a) => a.ngoId === currentNgoId && a.verifiedByNgo === true && Number(a.verifiedHours) > 0
    );
  }, [attendance, currentNgoId]);

  const eligibleRecords = useMemo(() => {
    return verifiedRecords.filter((att) => {
      const alreadyIssued = certificates.some(
        (c) =>
          c.volunteerId === att.volunteerId &&
          c.eventId === att.eventId &&
          c.status !== "Revoked"
      );
      return !alreadyIssued;
    });
  }, [verifiedRecords, certificates]);

  const selectedRecord = useMemo(
    () => verifiedRecords.find((r) => r.id === selectedRecordId) || null,
    [verifiedRecords, selectedRecordId]
  );

  const buildPreviewObject = (rec) => {
    if (!rec) return null;
    const ev = events.find((e) => e.id === rec.eventId);
    return {
      id: `CERT-${new Date().getFullYear()}-PREVIEW`,
      certificateName: `Certificate of Participation - ${rec.eventTitle}`,
      volunteerId: rec.volunteerId,
      volunteerName: rec.volunteerName,
      volunteerEmail: rec.volunteerEmail,
      ngoId: currentNgoId,
      ngoName: currentNgoName,
      ngoSignatoryName: signatoryName || currentNgoName,
      ngoSignatoryTitle: signatoryTitle || "Authorized Signatory",
      eventId: rec.eventId,
      eventName: rec.eventTitle,
      activityName: rec.eventTitle,
      totalVerifiedHours: rec.verifiedHours,
      completionDate:
        rec.serviceDate || ev?.date || new Date().toISOString().split("T")[0],
      issuedAt: new Date().toISOString(),
      verificationCode: "V-PREVIEW",
      skillsDemonstrated: ev?.skillsRequired || ["Community Service"],
    };
  };

  const handleIssueCertificate = async (e) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!isNgoVerified) {
      setErrorMessage("Only verified NGOs can issue official certificates.");
      return;
    }

    const record = verifiedRecords.find((r) => r.id === selectedRecordId);
    if (!record) {
      setErrorMessage("Please select an eligible volunteer with verified hours.");
      return;
    }

    setIssuing(true);
    const ev = events.find((item) => item.id === record.eventId);
    const completionDate =
      record.serviceDate || ev?.date || new Date().toISOString().split("T")[0];

    const previewDraft = buildPreviewObject(record);
    let pdfBlob = null;
    try {
      pdfBlob = getCertificatePDFBlob(previewDraft);
    } catch {
      pdfBlob = null;
    }

    const res = await issueCertificateRecord({
      certificateName: `Certificate of Excellence - ${record.eventTitle}`,
      volunteerId: record.volunteerId,
      volunteerName: record.volunteerName,
      email: record.volunteerEmail,
      eventId: record.eventId,
      eventName: record.eventTitle,
      ngoId: currentNgoId,
      ngoName: currentNgoName,
      ngoSignatoryName: signatoryName || user?.displayName || currentNgoName,
      ngoSignatoryTitle: signatoryTitle || "Authorized Signatory",
      totalVerifiedHours: record.verifiedHours,
      completionDate,
      issuedBy: signatoryName || user?.displayName || currentNgoName,
      skillsDemonstrated: ev?.skillsRequired || ["Civic Leadership", "Community Outreach"],
      pdfBlob,
    });

    setIssuing(false);

    if (res.success && res.certificate) {
      await firestoreAuditLogs.log({
        actorId: user?.uid,
        actorName: currentNgoName,
        actorRole: "ngo",
        action: "NGO_CERTIFICATE_ISSUED",
        targetType: "certificate",
        targetId: res.certificate.id,
        targetName: `${record.volunteerName} - ${record.eventTitle}`,
        details: `${record.verifiedHours} verified hours`,
      });
      setToastMessage(
        `Certificate ${res.certificate.id} generated for ${record.volunteerName}!`
      );
      setTimeout(() => setToastMessage(null), 4000);
      setModalOpen(false);
      setSelectedRecordId("");
    } else {
      setErrorMessage(res.message);
    }
  };

  const filteredCerts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certificates.filter(
      (c) =>
        q === "" ||
        (c.id || "").toLowerCase().includes(q) ||
        (c.volunteerName || "").toLowerCase().includes(q) ||
        (c.eventName || c.activityName || "").toLowerCase().includes(q)
    );
  }, [certificates, search]);

  const paginatedCerts = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredCerts.slice(start, start + PAGE_SIZE);
  }, [filteredCerts, page]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Certificate Generation &amp; Registry
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Generate, preview, and download official PDF certificates for volunteers after verifying attendance and hours.
          </p>
        </div>

        <button
          onClick={() => {
            setModalOpen(true);
            setErrorMessage(null);
            if (eligibleRecords.length > 0) {
              setSelectedRecordId(eligibleRecords[0].id);
            }
          }}
          disabled={!isNgoVerified}
          className="px-4 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5 shrink-0 disabled:opacity-50"
        >
          <Plus className="w-4 h-4" /> Generate Certificate
        </button>
      </div>

      {toastMessage && (
        <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-800 text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-indigo-600" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="p-4 bg-slate-100 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div>
          <span className="font-bold text-slate-800">
            {eligibleRecords.length} Volunteers Eligible for Certificate Generation
          </span>
          <p className="text-slate-500 text-[11px] mt-0.5">
            Only volunteers whose participation and positive hours have been verified in Time Management appear here.
          </p>
        </div>
        {eligibleRecords.length > 0 && isNgoVerified && (
          <button
            onClick={() => {
              setModalOpen(true);
              setSelectedRecordId(eligibleRecords[0].id);
            }}
            className="px-3 py-1.5 bg-indigo-700 text-white rounded-lg font-semibold hover:bg-indigo-800 w-fit"
          >
            Generate Now
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900">
            Generated Certificates ({filteredCerts.length})
          </h3>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search certificate ID, volunteer, or event..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        {filteredCerts.length === 0 ? (
          <div className="p-16 text-center text-slate-400 text-xs space-y-2">
            <Award className="w-10 h-10 text-slate-300 mx-auto" />
            <h4 className="text-base font-bold text-slate-800">No certificates generated yet</h4>
            <p>Verify volunteer hours in Time Management first, then generate official PDF certificates.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-6">Certificate ID</th>
                  <th className="py-3 px-6">Volunteer</th>
                  <th className="py-3 px-6">Event</th>
                  <th className="py-3 px-6">Verified Hours</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedCerts.map((cert) => (
                  <tr key={cert.id} className="hover:bg-slate-50/60">
                    <td className="py-4 px-6 font-mono text-[11px] font-bold text-indigo-800">
                      {cert.id}
                    </td>
                    <td className="py-4 px-6">
                      <div className="font-bold text-slate-900">{cert.volunteerName}</div>
                      <div className="text-[11px] text-slate-400">{cert.volunteerEmail || cert.email}</div>
                    </td>
                    <td className="py-4 px-6 font-semibold text-slate-800">
                      {cert.eventName || cert.activityName}
                    </td>
                    <td className="py-4 px-6 font-bold text-primary">
                      {cert.totalVerifiedHours} Hours
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          cert.status === "Revoked"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {cert.status || "Issued"}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setPreviewCert(cert)}
                          className="p-1.5 border border-slate-200 text-slate-600 hover:text-primary rounded-lg"
                          title="Preview Certificate"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => downloadCertificateAsPDF(cert)}
                          className="px-3 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold inline-flex items-center gap-1 shadow-sm"
                        >
                          <Download className="w-3.5 h-3.5" /> PDF
                        </button>
                        <Link
                          href={`/verify-certificate/${cert.id}`}
                          target="_blank"
                          className="p-1.5 text-slate-500 hover:text-primary rounded-lg border border-slate-200"
                          title="Verify authenticity"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          currentPage={page}
          totalItems={filteredCerts.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      {/* Modal: Generate Certificate */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-accent" />
                <h3 className="text-base font-bold text-slate-900">Generate Official Certificate</h3>
              </div>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMessage && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {eligibleRecords.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 space-y-2">
                <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
                <p className="font-bold text-slate-800">No pending eligible volunteers</p>
                <p>
                  Verify volunteer attendance and hours in the Time Management section first. Volunteers who already have an active certificate for an event are automatically excluded to prevent duplicates.
                </p>
              </div>
            ) : (
              <form onSubmit={handleIssueCertificate} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Eligible Volunteer &amp; Verified Event *
                  </label>
                  <select
                    value={selectedRecordId}
                    onChange={(e) => setSelectedRecordId(e.target.value)}
                    required
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {eligibleRecords.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.volunteerName} — {r.eventTitle} ({r.verifiedHours} verified hrs)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Authorized NGO Signatory *
                    </label>
                    <input
                      type="text"
                      required
                      value={signatoryName}
                      onChange={(e) => setSignatoryName(e.target.value)}
                      placeholder="Signatory full name"
                      className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Signatory Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={signatoryTitle}
                      onChange={(e) => setSignatoryTitle(e.target.value)}
                      className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
                    />
                  </div>
                </div>

                {selectedRecord && (
                  <div className="p-3 bg-indigo-50 rounded-xl text-xs text-indigo-900 space-y-1">
                    <div className="font-bold flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <ShieldCheck className="w-4 h-4 text-indigo-600" /> Certificate Summary
                      </span>
                      <button
                        type="button"
                        onClick={() => setPreviewCert(buildPreviewObject(selectedRecord))}
                        className="text-primary underline font-bold inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> Preview Certificate
                      </button>
                    </div>
                    <p className="text-[11px] text-indigo-800">
                      {selectedRecord.volunteerName} · {selectedRecord.verifiedHours} Verified Hours ·{" "}
                      {selectedRecord.eventTitle}
                    </p>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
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
                    {issuing ? "Generating..." : "Generate Certificate"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Visual Certificate Preview Modal */}
      {previewCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border-4 border-indigo-700 space-y-5 relative">
            <button
              onClick={() => setPreviewCert(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="border-2 border-teal-500/40 rounded-2xl p-6 sm:p-8 text-center space-y-4 bg-slate-50/40">
              <div className="text-[11px] font-bold uppercase tracking-widest text-teal-700">
                ImpactBridge Official Credential · {previewCert.ngoName}
              </div>
              <h2 className="text-2xl font-extrabold text-indigo-950 tracking-tight">
                CERTIFICATE OF PARTICIPATION
              </h2>
              <p className="text-xs text-slate-500 italic">This official credential certifies that</p>
              <div className="text-2xl sm:text-3xl font-extrabold text-indigo-800 border-b border-slate-300 pb-2 max-w-md mx-auto">
                {previewCert.volunteerName}
              </div>
              <p className="text-xs text-slate-600">
                successfully completed{" "}
                <strong className="text-slate-900">{previewCert.totalVerifiedHours} Verified Hours</strong> in{" "}
                <strong className="text-indigo-800">&ldquo;{previewCert.eventName || previewCert.activityName}&rdquo;</strong>
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 text-[11px] text-slate-600">
                <div>
                  <span className="block text-slate-400 uppercase text-[10px]">Completion Date</span>
                  <strong className="text-slate-800">{previewCert.completionDate}</strong>
                </div>
                <div>
                  <span className="block text-slate-400 uppercase text-[10px]">Issue Date</span>
                  <strong className="text-slate-800">
                    {new Date(previewCert.issuedAt || previewCert.issueDate).toLocaleDateString()}
                  </strong>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="block text-slate-400 uppercase text-[10px]">Certificate ID</span>
                  <strong className="font-mono text-indigo-700">{previewCert.id}</strong>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs">
                <div className="text-left">
                  <div className="font-serif italic text-indigo-800 font-bold">
                    {previewCert.ngoSignatoryName || currentNgoName}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {previewCert.ngoSignatoryTitle || "Authorized NGO Signatory"}
                  </div>
                </div>
                <button
                  onClick={() => downloadCertificateAsPDF(previewCert)}
                  className="px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
