"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { store } from "@/lib/store";
import { useRealtimeCertificates, useRealtimeAttendance } from "@/hooks/useRealtime";
import { Certificate, AttendanceRecord } from "@/types";
import {
  Award,
  Download,
  Plus,
  CheckCircle,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  X,
} from "lucide-react";
import { generateCertificatePDF } from "@/lib/pdfGenerator";
import Link from "next/link";

export default function NgoCertificatesPage() {
  const { ngo, user } = useAuth();
  const currentNgoId = ngo ? ngo.id : "ngo-1";
  const currentNgoName = ngo ? ngo.name : "Green Earth Foundation";

  const { certificates } = useRealtimeCertificates(undefined, currentNgoId);
  const { attendance } = useRealtimeAttendance(currentNgoId);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedRecordId, setSelectedRecordId] = useState("");
  const [signatoryName, setSignatoryName] = useState(user?.displayName || "Marcus Thorne");
  const [signatoryTitle, setSignatoryTitle] = useState("Executive Director");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Volunteers eligible for certificate (have verified hours and not already issued)
  const attendanceRecords = useMemo(() => {
    return attendance.filter((a) => a.ngoId === currentNgoId && a.verifiedByNgo && a.verifiedHours > 0);
  }, [attendance, currentNgoId]);

  const eligibleRecords = useMemo(() => {
    return attendanceRecords.filter((att) => {
      const alreadyIssued = certificates.some(
        (c) => c.volunteerId === att.volunteerId && c.eventId === att.eventId
      );
      return !alreadyIssued;
    });
  }, [attendanceRecords, certificates]);

  const handleIssueCertificate = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const record = attendanceRecords.find((r) => r.id === selectedRecordId);
    if (!record) {
      setErrorMessage("Please select a volunteer attendance record.");
      return;
    }

    const event = store.getEvent(record.eventId);

    const res = store.issueCertificate({
      volunteerId: record.volunteerId,
      volunteerName: record.volunteerName,
      volunteerEmail: record.volunteerEmail,
      ngoId: currentNgoId,
      ngoName: currentNgoName,
      ngoSignatoryName: signatoryName,
      ngoSignatoryTitle: signatoryTitle,
      eventId: record.eventId,
      activityName: record.eventTitle,
      category: event?.category || "Community Development",
      totalVerifiedHours: record.verifiedHours,
      completionDate: event?.date || new Date().toISOString().split("T")[0],
      skillsDemonstrated: event?.skillsRequired || ["Civic Leadership", "Community Outreach"],
    });

    if (res.success && res.certificate) {
      setToastMessage(`Certificate ${res.certificate.id} issued successfully to ${record.volunteerName}!`);
      setTimeout(() => setToastMessage(null), 4000);
      setModalOpen(false);
      setSelectedRecordId("");
    } else {
      setErrorMessage(res.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Certificate Generation & Issuance
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Issue official digital credentials to volunteers who completed activities with verified hours.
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
          className="px-4 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5 transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" /> Issue New Certificate
        </button>
      </div>

      {toastMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2 animate-in fade-in duration-150">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Issuance Readiness Banner */}
      <div className="p-4 bg-slate-100 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div>
          <span className="font-bold text-slate-800">
            {eligibleRecords.length} Volunteers Eligible for Certificate Issuance
          </span>
          <p className="text-slate-500 text-[11px] mt-0.5">
            Only volunteers with completed attendance and verified positive hours can receive certificates.
          </p>
        </div>
        {eligibleRecords.length > 0 && (
          <button
            onClick={() => {
              setModalOpen(true);
              setSelectedRecordId(eligibleRecords[0].id);
            }}
            className="px-3 py-1.5 bg-emerald-700 text-white rounded-lg font-semibold hover:bg-emerald-800 w-fit"
          >
            Review Eligible Volunteers
          </button>
        )}
      </div>

      {/* Issued Certificates Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            Issued Certificates Directory ({certificates.length})
          </h3>
          <span className="text-xs text-slate-500 font-medium">All certified records</span>
        </div>

        {certificates.length === 0 ? (
          <div className="p-16 text-center text-slate-400 text-xs space-y-2">
            <Award className="w-10 h-10 text-slate-300 mx-auto" />
            <h4 className="text-base font-bold text-slate-800">No certificates issued yet</h4>
            <p>Verify volunteer attendance hours first, then issue official certificates.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-6">Certificate ID</th>
                  <th className="py-3 px-6">Volunteer Name</th>
                  <th className="py-3 px-6">Activity / Event</th>
                  <th className="py-3 px-6">Verified Hours</th>
                  <th className="py-3 px-6">Issue Date</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {certificates.map((cert) => (
                  <tr key={cert.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6 font-mono text-[11px] font-bold text-emerald-800">
                      {cert.id}
                    </td>
                    <td className="py-4 px-6">
                      <div className="font-bold text-slate-900">{cert.volunteerName}</div>
                      <div className="text-[11px] text-slate-400">{cert.volunteerEmail}</div>
                    </td>
                    <td className="py-4 px-6 font-semibold text-slate-800">{cert.activityName}</td>
                    <td className="py-4 px-6 font-bold text-primary">
                      {cert.totalVerifiedHours} Hours
                    </td>
                    <td className="py-4 px-6 text-slate-500">
                      {new Date(cert.issuedAt).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-6 text-right space-x-2">
                      <button
                        onClick={() => generateCertificatePDF(cert)}
                        className="px-3 py-1.5 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold inline-flex items-center gap-1 shadow-sm"
                        title="Download PDF"
                      >
                        <Download className="w-3.5 h-3.5" /> PDF
                      </button>
                      <Link
                        href={`/verify-certificate/${cert.id}`}
                        target="_blank"
                        className="p-1.5 text-slate-500 hover:text-primary rounded-lg border border-slate-200 inline-block"
                        title="Public verification URL"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Issue Certificate */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-accent" />
                <h3 className="text-base font-bold text-slate-900">Issue Official Certificate</h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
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
                  All completed volunteers with verified hours already have certificates issued!
                  To issue more, verify attendance for upcoming volunteers in the Attendance tab.
                </p>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="mt-2 px-4 py-2 bg-slate-800 text-white rounded-lg font-semibold"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleIssueCertificate} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Eligible Volunteer & Completed Initiative *
                  </label>
                  <select
                    value={selectedRecordId}
                    onChange={(e) => setSelectedRecordId(e.target.value)}
                    required
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
                  >
                    {eligibleRecords.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.volunteerName} - {r.eventTitle} ({r.verifiedHours} verified hrs)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Signatory Name
                    </label>
                    <input
                      type="text"
                      required
                      value={signatoryName}
                      onChange={(e) => setSignatoryName(e.target.value)}
                      className="w-full text-xs p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Signatory Title
                    </label>
                    <input
                      type="text"
                      required
                      value={signatoryTitle}
                      onChange={(e) => setSignatoryTitle(e.target.value)}
                      className="w-full text-xs p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="p-3 bg-emerald-50 rounded-xl text-xs text-emerald-900 space-y-1">
                  <div className="font-bold flex items-center gap-1">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" /> Certificate Validation
                  </div>
                  <p className="text-[11px] text-emerald-700">
                    A unique certificate ID and security hash will be generated. The credential will be immediately available for download by both you and the volunteer.
                  </p>
                </div>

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
                    className="px-5 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary-dark rounded-lg shadow-sm"
                  >
                    Issue Certificate Now
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
