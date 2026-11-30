"use client";

import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { CheckCircle2, Plus, X } from "lucide-react";

export default function VolunteerProfilePage() {
  const { user, updateCurrentUser } = useAuth();

  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || "");
  const [gender, setGender] = useState(user?.gender || "");
  const [location, setLocation] = useState(user?.location || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [skills, setSkills] = useState(user?.skills || ["Teamwork", "First Aid"]);
  const [newSkill, setNewSkill] = useState("");
  const [saved, setSaved] = useState(false);

  if (!user) return null;

  const handleAddSkill = (e) => {
    e.preventDefault();
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill("");
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
  };

  const handleSave = (e) => {
    e.preventDefault();
    updateCurrentUser({
      displayName,
      phoneNumber,
      gender,
      location,
      bio,
      skills,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Volunteer Profile & Skills</h1>
        <p className="text-xs text-slate-500 mt-1">
          Keep your volunteer credentials and skills up to date so NGOs can match you with the right opportunities.
        </p>
      </div>

      {saved && (
        <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-indigo-600" />
          <span>Profile changes saved successfully!</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-subtle space-y-6">
        {/* Avatar & Basic meta */}
        <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
          <img
            src={
              user.photoURL ||
              "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80"
            }
            alt={user.displayName}
            className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shadow-sm"
          />
          <div>
            <h3 className="text-base font-bold text-slate-900">{user.displayName}</h3>
            <p className="text-xs text-slate-500">{user.email}</p>
            <span className="text-[10px] text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded font-semibold mt-1 inline-block">
              {user.totalHours || 0} Total Verified Hours
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email (Permanent)</label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl text-slate-500 bg-slate-50 cursor-not-allowed"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone</label>
            <input
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="+1 (555) 000-0000"
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-white focus:outline-none focus:border-primary"
            >
              <option value="">-- Select Gender --</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Current City / Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="San Francisco, CA"
              className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">About You / Volunteer Bio</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share what motivates you to volunteer and past community projects..."
            className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
          />
        </div>

        {/* Skills Tag Management */}
        <div className="space-y-2 pt-2">
          <label className="block text-xs font-semibold text-slate-700">
            Skills & Specializations (Included on applications & certificates)
          </label>
          <div className="flex flex-wrap gap-2 mb-2">
            {skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1.5 text-xs bg-indigo-50 text-indigo-900 border border-indigo-200/80 px-3 py-1 rounded-full font-medium"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => handleRemoveSkill(skill)}
                  className="hover:text-rose-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              placeholder="e.g. Wildlife First Aid, Spanish Translation, Gardening..."
              className="flex-1 text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-primary"
            />
            <button
              type="button"
              onClick={handleAddSkill}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Skill
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            className="px-6 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
          >
            Save Profile Changes
          </button>
        </div>
      </form>
    </div>
  );
}
