"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { store } from "@/lib/store";
import { firestoreEventRegistrations, isFirestoreReady } from "@/lib/firestoreService";
import { X, Calendar, Clock, MapPin, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import Link from "next/link";

export default function ApplyModal({ event, isOpen, onClose, onSuccess }) {
  const { user, role } = useAuth();
  const [statement, setStatement] = useState("");
  const [phone, setPhone] = useState(user?.phoneNumber || user?.phone || "");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setPhone(user?.phoneNumber || user?.phone || "");
      setResult(null);
      setStatement("");
    }
  }, [isOpen, user]);

  if (!isOpen) return null;

  if (!user) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
        <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-100 text-center space-y-4">
          <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Sign in to Register</h3>
          <p className="text-xs text-slate-600">
            Please log in or register as a volunteer to sign up for &ldquo;{event.title}&rdquo;.
          </p>
          <div className="flex gap-2 justify-center pt-2">
            <Link
              href="/auth/login"
              className="px-4 py-2 bg-primary text-white rounded-lg text-xs font-semibold hover:bg-primary-dark"
            >
              Sign In
            </Link>
            <button
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (role !== "volunteer") {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
        <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-100 text-center space-y-4">
          <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Volunteer Account Required</h3>
          <p className="text-xs text-slate-600">
            Only authenticated volunteer accounts can register for community events. You are currently signed in as <strong className="capitalize">{role}</strong>.
          </p>
          <div className="flex gap-2 justify-center pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 text-white rounded-lg text-xs font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!statement.trim()) return;

    setSubmitting(true);
    setResult(null);

    let res;
    if (isFirestoreReady()) {
      res = await firestoreEventRegistrations.register({
        volunteerId: user.uid,
        volunteerName: user.displayName || user.fullName || user.email,
        email: user.email,
        phone: phone.trim(),
        location: user.location || "",
        bio: user.bio || "",
        eventId: event.id,
        eventName: event.title,
        eventDate: event.date,
        eventCategory: event.category,
        ngoId: event.ngoId,
        ngoName: event.ngoName,
        skills: user.skills || ["Teamwork"],
        motivationStatement: statement.trim(),
      });
    } else {
      res = store.applyForEvent({
        eventId: event.id,
        eventTitle: event.title,
        eventDate: event.date,
        eventCategory: event.category,
        ngoId: event.ngoId,
        ngoName: event.ngoName,
        volunteerId: user.uid,
        volunteerName: user.displayName,
        volunteerEmail: user.email,
        volunteerPhone: phone || user.phoneNumber || "",
        skills: user.skills || ["Teamwork"],
        motivationStatement: statement.trim(),
      });
    }

    setSubmitting(false);
    setResult(res);

    if (res.success && onSuccess) {
      onSuccess();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-indigo-400 uppercase tracking-wider">
              Event Registration
            </span>
            <h3 className="text-base font-bold truncate max-w-xs sm:max-w-md">{event.title}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Event Quick Snapshot */}
        <div className="bg-indigo-50/50 px-5 py-3 border-b border-indigo-100 flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-1.5 font-medium">
            <Calendar className="w-3.5 h-3.5 text-primary" />
            {event.date}
          </div>
          <div className="flex items-center gap-1.5 font-medium">
            <Clock className="w-3.5 h-3.5 text-primary" />
            {event.startTime} - {event.endTime} ({event.durationHours} hrs)
          </div>
          <div className="flex items-center gap-1.5 font-medium">
            <MapPin className="w-3.5 h-3.5 text-primary" />
            {event.city} ({event.locationType})
          </div>
        </div>

        {result ? (
          <div className="p-6 text-center space-y-4">
            {result.success ? (
              <>
                <div className="w-14 h-14 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="text-lg font-bold text-slate-900">Registration Saved!</h4>
                <p className="text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
                  {result.message} You can track your registration status and apply for your certificate once approved from your Volunteer Dashboard.
                </p>
                <div className="pt-2 flex justify-center gap-3">
                  <Link
                    href="/dashboard/volunteer"
                    className="px-4 py-2 bg-primary text-white rounded-lg text-xs font-semibold hover:bg-primary-dark"
                  >
                    Go to Dashboard
                  </Link>
                  <button
                    onClick={onClose}
                    className="px-4 py-2 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-50"
                  >
                    Close
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="w-14 h-14 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto">
                  <AlertCircle className="w-8 h-8" />
                </div>
                <h4 className="text-base font-bold text-slate-900">Registration Not Submitted</h4>
                <p className="text-xs text-slate-600">{result.message}</p>
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-800 text-white rounded-lg text-xs font-semibold"
                >
                  Back to Opportunity
                </button>
              </>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Volunteer Applicant
              </label>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 flex justify-between">
                <div>
                  <span className="font-bold text-slate-900">{user.displayName}</span>
                  <span className="text-slate-500 block text-[11px]">{user.email}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full font-semibold">
                    Verified Account
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Phone Number (Optional)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 000-0000"
                className="w-full text-xs border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Why would you like to volunteer for this activity? <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={3}
                value={statement}
                onChange={(e) => setStatement(e.target.value)}
                placeholder="Share your interest, relevant skills, or prior experience..."
                className="w-full text-xs border border-slate-200 rounded-lg p-3 text-slate-800 focus:outline-none focus:border-primary"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Your registration will be stored in Firestore with initial status Pending until reviewed by an Admin.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !statement.trim()}
                className="px-5 py-2 text-xs font-semibold text-white bg-primary hover:bg-primary-dark rounded-lg shadow-sm disabled:opacity-50 transition-colors inline-flex items-center gap-1.5"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {submitting ? "Submitting..." : "Confirm & Register"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
