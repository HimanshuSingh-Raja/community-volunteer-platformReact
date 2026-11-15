"use client";

import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { store } from "@/lib/store";
import { Building2, ShieldCheck, CheckCircle2 } from "lucide-react";

export default function NgoProfilePage() {
  const { ngo, user } = useAuth();

  const currentNgo = ngo || store.getNgo("ngo-1");

  const [name, setName] = useState(currentNgo?.name || "Green Earth Foundation");
  const [logo, setLogo] = useState(
    currentNgo?.logo ||
      "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=300&auto=format&fit=crop&q=80"
  );
  const [coverImage, setCoverImage] = useState(
    currentNgo?.coverImage ||
      "https://images.unsplash.com/photo-1448375240586-882707db888b?w=1200&auto=format&fit=crop&q=80"
  );
  const [description, setDescription] = useState(currentNgo?.description || "");
  const [mission, setMission] = useState(currentNgo?.mission || "");
  const [vision, setVision] = useState(currentNgo?.vision || "");
  const [location, setLocation] = useState(currentNgo?.location || "San Francisco, CA");
  const [city, setCity] = useState(currentNgo?.city || "San Francisco");
  const [contactEmail, setContactEmail] = useState(currentNgo?.contactEmail || "ngo@greenearth.org");
  const [contactPhone, setContactPhone] = useState(currentNgo?.contactPhone || "+1 (555) 876-5432");
  const [website, setWebsite] = useState(currentNgo?.website || "https://greenearth-foundation.org");
  const [saved, setSaved] = useState(false);

  if (!currentNgo) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    store.saveNgo({
      ...currentNgo,
      name,
      logo,
      coverImage,
      description,
      mission,
      vision,
      location,
      city,
      contactEmail,
      contactPhone,
      website,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Organization Profile & Identity
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Update your public profile, impact statement, and contact details visible to volunteers and administrators.
        </p>
      </div>

      {saved && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Organization profile updated successfully!</span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-subtle space-y-6"
      >
        <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
          <img
            src={logo}
            alt={name}
            className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shadow-sm"
          />
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
              {name}
              {currentNgo.status === "verified" && (
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
              )}
            </h3>
            <span className="text-[11px] text-slate-500">{city}, CA</span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ml-2 ${
                currentNgo.status === "verified"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {currentNgo.status === "verified" ? "Verified Partner" : "Pending Verification"}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Organization Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Official Website URL
            </label>
            <input
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Contact Email
            </label>
            <input
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Contact Phone
            </label>
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Logo Image URL
            </label>
            <input
              type="url"
              value={logo}
              onChange={(e) => setLogo(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Cover Image URL
            </label>
            <input
              type="url"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            General Overview Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full text-xs p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mission Statement
            </label>
            <textarea
              rows={3}
              value={mission}
              onChange={(e) => setMission(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Vision Statement
            </label>
            <textarea
              rows={3}
              value={vision}
              onChange={(e) => setVision(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            className="px-6 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
          >
            Save Organization Profile
          </button>
        </div>
      </form>
    </div>
  );
}
