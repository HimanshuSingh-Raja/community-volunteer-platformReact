"use client";

import React, { useState } from "react";
import { User, Building2, ShieldCheck, ArrowRight, X, AlertCircle } from "lucide-react";

export default function GoogleRoleModal({
  isOpen,
  googleUser,
  onComplete,
  onCancel,
}) {
  const [selectedRole, setSelectedRole] = useState("volunteer");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [gender, setGender] = useState("");

  // Volunteer Fields
  const [skills, setSkills] = useState("Community Service, Event Assistance");

  // NGO Fields
  const [orgName, setOrgName] = useState(googleUser.displayName || "");
  const [cause, setCause] = useState("Community Development");
  const [mission, setMission] = useState("");
  const [phone, setPhone] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (selectedRole === "ngo" && !orgName.trim()) {
        setError("Please enter your organization name.");
        setLoading(false);
        return;
      }

      if (!gender) {
        setError(selectedRole === "ngo" ? "Please select representative's gender." : "Please select your gender.");
        setLoading(false);
        return;
      }

      const extraData = {
        phoneNumber: phone,
        gender,
      };

      if (selectedRole === "volunteer") {
        extraData.skills = skills.split(",").map((s) => s.trim()).filter(Boolean);
      } else {
        extraData.ngoData = {
          name: orgName.trim(),
          causes: [cause],
          mission: mission.trim() || "Dedicated to impactful community action.",
          contactPhone: phone || "+1 (555) 000-0000",
        };
      }

      await onComplete(selectedRole, extraData);
    } catch (err) {
      setError(err.message || "Failed to finalize account setup.");
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <img
              src={
                googleUser.photoURL ||
                "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"
              }
              alt={googleUser.displayName}
              className="w-12 h-12 rounded-full border-2 border-primary object-cover"
            />
            <div>
              <div className="inline-flex items-center gap-1 text-[11px] font-bold text-primary uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" /> Google Account Connected
              </div>
              <h3 className="text-base font-bold text-slate-900 leading-snug">
                Welcome, {googleUser.displayName}!
              </h3>
              <p className="text-xs text-slate-500">{googleUser.email}</p>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Select Your Platform Role:
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedRole("volunteer")}
                className={`p-4 rounded-2xl border text-left transition-all ${
                  selectedRole === "volunteer"
                    ? "border-primary bg-indigo-50/70 shadow-sm"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 ${
                    selectedRole === "volunteer"
                      ? "bg-primary text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <User className="w-4 h-4" />
                </div>
                <div className="font-bold text-xs text-slate-900">Volunteer</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Browse events, earn verified hours & certificates
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedRole("ngo")}
                className={`p-4 rounded-2xl border text-left transition-all ${
                  selectedRole === "ngo"
                    ? "border-primary bg-indigo-50/70 shadow-sm"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 ${
                    selectedRole === "ngo"
                      ? "bg-primary text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="font-bold text-xs text-slate-900">NGO / Organizer</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Post campaigns, approve volunteers & issue certificates
                </div>
              </button>
            </div>
          </div>

          {/* Dynamic Additional Role Fields */}
          {selectedRole === "volunteer" ? (
            <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Gender *
                </label>
                <select
                  required
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full text-xs px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
                >
                  <option value="" disabled>-- Select Gender * --</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Skills & Interests (Comma separated)
                </label>
                <input
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder="e.g. Teaching, Gardening, First Aid"
                  className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Organization Name *
                </label>
                <input
                  type="text"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="e.g. Clean Ocean Project"
                  className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Representative Gender *
                </label>
                <select
                  required
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full text-xs px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
                >
                  <option value="" disabled>-- Select Gender * --</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Primary Cause
                  </label>
                  <select
                    value={cause}
                    onChange={(e) => setCause(e.target.value)}
                    className="w-full text-xs px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
                  >
                    <option value="Environment">Environment</option>
                    <option value="Education">Education</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Community Development">Community Development</option>
                    <option value="Animal Welfare">Animal Welfare</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Mission Statement
                </label>
                <textarea
                  rows={2}
                  value={mission}
                  onChange={(e) => setMission(e.target.value)}
                  placeholder="Briefly state your organization's mission..."
                  className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
                />
              </div>

              <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200">
                Notice: New NGO accounts are marked as <strong>Pending</strong> for platform administrator verification.
              </p>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <span>Setting Up Your Account...</span>
              ) : (
                <>
                  <span>Complete Setup & Enter Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
