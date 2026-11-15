"use client";

import React, { useState } from "react";
import { store } from "@/lib/store";
import { useRealtimeUsers } from "@/hooks/useRealtime";
import { User } from "@/types";
import { Users, Search, ShieldCheck, UserX, UserCheck, Check } from "lucide-react";

export default function AdminUsersPage() {
  const { users } = useRealtimeUsers();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const handleToggleStatus = (user: User) => {
    const nextStatus = user.status === "suspended" ? "active" : "suspended";
    store.updateUserStatus(user.uid, nextStatus);
    setToastMsg(`User "${user.displayName}" account status set to ${nextStatus.toUpperCase()}.`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const filtered = users.filter((u) => {
    const matchRole = roleFilter === "All" || u.role === roleFilter;
    const matchSearch =
      search === "" ||
      u.displayName.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase());
    return matchRole && matchSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Platform User Management
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Monitor user accounts, verify platform roles, and manage access permissions.
        </p>
      </div>

      {toastMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2 animate-in fade-in duration-150">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Filter / Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-subtle flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by user name or email..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-slate-500 font-medium">Filter Role:</span>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-primary"
          >
            <option value="All">All Roles ({users.length})</option>
            <option value="volunteer">Volunteers</option>
            <option value="ngo">NGO Representatives</option>
            <option value="admin">Administrators</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-6">User Profile</th>
                <th className="py-3 px-6">Platform Role</th>
                <th className="py-3 px-6">Location</th>
                <th className="py-3 px-6">Verified Hours</th>
                <th className="py-3 px-6">Account Status</th>
                <th className="py-3 px-6 text-right">Access Management</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((u) => {
                const isSuspended = u.status === "suspended";
                return (
                  <tr key={u.uid} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            u.photoURL ||
                            "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"
                          }
                          alt={u.displayName}
                          className="w-9 h-9 rounded-xl object-cover border border-slate-200"
                        />
                        <div>
                          <div className="font-bold text-slate-900">{u.displayName}</div>
                          <div className="text-[11px] text-slate-400">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                          u.role === "admin"
                            ? "bg-purple-100 text-purple-800"
                            : u.role === "ngo"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-orange-100 text-orange-800"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-slate-600">{u.location || "California, USA"}</td>
                    <td className="py-4 px-6 font-semibold text-slate-800">
                      {u.role === "volunteer" ? `${u.totalHours || 0} Hours` : "N/A"}
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          isSuspended
                            ? "bg-rose-100 text-rose-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {isSuspended ? "Suspended" : "Active"}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      {u.role !== "admin" && (
                        <button
                          onClick={() => handleToggleStatus(u)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ml-auto ${
                            isSuspended
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-300"
                              : "border border-slate-200 text-rose-600 hover:bg-rose-50"
                          }`}
                        >
                          {isSuspended ? (
                            <>
                              <UserCheck className="w-3.5 h-3.5" /> Activate
                            </>
                          ) : (
                            <>
                              <UserX className="w-3.5 h-3.5" /> Suspend
                            </>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
