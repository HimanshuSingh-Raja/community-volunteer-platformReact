"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { firestoreNgos } from "@/lib/firestoreService";
import { ShieldCheck, CheckCircle2 } from "lucide-react";

export default function NgoProfilePage() {
  const { ngo, setNgo } = useAuth();

  const [name, setName] = useState(ngo?.name || "");
  const [logo, setLogo] = useState(ngo?.logo || "");
  const [coverImage, setCoverImage] = useState(ngo?.coverImage || "");
  const [description, setDescription] = useState(ngo?.description || "");
  const [mission, setMission] = useState(ngo?.mission || "");
  const [vision, setVision] = useState(ngo?.vision || "");
  const [location, setLocation] = useState(ngo?.location || "");
  const [city, setCity] = useState(ngo?.city || "");
  const [contactEmail, setContactEmail] = useState(ngo?.contactEmail || "");
  const [contactPhone, setContactPhone] = useState(ngo?.contactPhone || "");
  const [website, setWebsite] = useState(ngo?.website || "");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (ngo) {
      setName(ngo.name || "");
      setLogo(ngo.logo || "");
      setCoverImage(ngo.coverImage || "");
      setDescription(ngo.description || "");
      setMission(ngo.mission || "");
      setVision(ngo.vision || "");
      setLocation(ngo.location || "");
      setCity(ngo.city || "");
      setContactEmail(ngo.contactEmail || "");
      setContactPhone(ngo.contactPhone || "");
      setWebsite(ngo.website || "");
    }
  }, [ngo]);

  if (!ngo) {
    return (
      <div className="p-12 text-center text-xs text-slate-500">
        Loading organization profile...
      </div>
    );
  }

  const handleSave = async (e) => {
    e.preventDefault();
    const updated = {
      ...ngo,
      name,
      organizationName: name,
      logo,
      coverImage,
      description,
      mission,
      vision,
      location,
      address: location,
      city,
      contactEmail,
      contactPhone,
      website,
    };
    await firestoreNgos.set(updated);
    if (setNgo) setNgo(updated);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Organization Profile &amp; Identity
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Update your organization&apos;s public profile, mission statement, and contact information in Cloud Firestore.
        </p>
      </div>

      {saved && (
        <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-indigo-600" />
          <span>Organization profile saved to Firestore!</span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-subtle space-y-6"
      >
        <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
          <img
            src={
              logo ||
              "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=300&auto=format&fit=crop&q=80"
            }
            alt={name}
            className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shadow-sm"
          />
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
              {name}
              {ngo.status === "verified" && <ShieldCheck className="w-4 h-4 text-indigo-600" />}
            </h3>
            <span className="text-[11px] text-slate-500">{city}</span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ml-2 uppercase ${
                ngo.status === "verified"
                  ? "bg-indigo-100 text-indigo-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {ngo.status}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Organization Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Official Website</label>
            <input
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Email</label>
            <input
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone</label>
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Address / Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Logo URL</label>
            <input
              type="url"
              value={logo}
              onChange={(e) => setLogo(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Cover Image URL</label>
            <input
              type="url"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mission</label>
            <textarea
              rows={3}
              value={mission}
              onChange={(e) => setMission(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Vision</label>
            <textarea
              rows={3}
              value={vision}
              onChange={(e) => setVision(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            className="px-6 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-semibold shadow-sm"
          >
            Save Organization Profile
          </button>
        </div>
      </form>
    </div>
  );
}
