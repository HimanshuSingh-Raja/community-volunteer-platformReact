"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  useRealtimePlatformConfig,
  useRealtimeAuditLogs,
} from "@/hooks/useRealtime";
import {
  firestorePlatformConfig,
  firestoreAuditLogs,
} from "@/lib/firestoreService";
import Pagination from "@/components/common/Pagination";
import {
  Settings,
  User,
  ShieldCheck,
  FileText,
  CheckCircle2,
  KeyRound,
  Search,
} from "lucide-react";

const PAGE_SIZE = 12;

export default function AdminSettingsPage() {
  const { user, updateCurrentUser, resetPassword } = useAuth();
  const { platformSettings } = useRealtimePlatformConfig();
  const { auditLogs, loading: logsLoading } = useRealtimeAuditLogs({ enabled: true });

  const [tab, setTab] = useState("profile");
  const [profileForm, setProfileForm] = useState({
    displayName: user?.displayName || "",
    phoneNumber: user?.phoneNumber || "",
    location: user?.location || "",
    bio: user?.bio || "",
  });
  const [configForm, setConfigForm] = useState(platformSettings);
  const [logSearch, setLogSearch] = useState("");
  const [logPage, setLogPage] = useState(1);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    setConfigForm(platformSettings);
  }, [platformSettings]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        displayName: user.displayName || "",
        phoneNumber: user.phoneNumber || "",
        location: user.location || "",
        bio: user.bio || "",
      });
    }
  }, [user]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    await updateCurrentUser(profileForm);
    await firestoreAuditLogs.log({
      actorId: user?.uid,
      actorName: profileForm.displayName,
      actorRole: "admin",
      action: "ADMIN_PROFILE_UPDATED",
      targetType: "user",
      targetId: user?.uid,
      targetName: profileForm.displayName,
    });
    showToast("Admin profile updated successfully.");
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    await firestorePlatformConfig.saveDoc("general", configForm);
    await firestoreAuditLogs.log({
      actorId: user?.uid,
      actorName: user?.displayName,
      actorRole: "admin",
      action: "PLATFORM_CONFIG_UPDATED",
      targetType: "platform_config",
      targetId: "general",
      targetName: "Platform Settings",
    });
    showToast("Platform configuration saved to Cloud Firestore.");
  };

  const handleSendPasswordReset = async () => {
    if (!user?.email) return;
    const res = await resetPassword(user.email);
    showToast(
      res.success
        ? `Password reset email sent to ${user.email}.`
        : res.error || "Failed to send password reset email."
    );
  };

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return auditLogs.filter(
      (l) =>
        q === "" ||
        (l.action || "").toLowerCase().includes(q) ||
        (l.actorName || "").toLowerCase().includes(q) ||
        (l.targetName || "").toLowerCase().includes(q) ||
        (l.details || "").toLowerCase().includes(q)
    );
  }, [auditLogs, logSearch]);

  const paginatedLogs = useMemo(() => {
    const start = (logPage - 1) * PAGE_SIZE;
    return filteredLogs.slice(start, start + PAGE_SIZE);
  }, [filteredLogs, logPage]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Admin Settings &amp; Security Audit Logs
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Manage your administrator profile, account security, platform configuration, and immutable audit trail.
        </p>
      </div>

      {toast && (
        <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-indigo-600" />
          <span>{toast}</span>
        </div>
      )}

      <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-subtle flex flex-wrap gap-1.5">
        <button
          onClick={() => setTab("profile")}
          className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
            tab === "profile" ? "bg-primary text-white" : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <User className="w-4 h-4" /> Admin Profile &amp; Account
        </button>
        <button
          onClick={() => setTab("config")}
          className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
            tab === "config" ? "bg-primary text-white" : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <Settings className="w-4 h-4" /> Platform Configuration
        </button>
        <button
          onClick={() => setTab("audit")}
          className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
            tab === "audit" ? "bg-primary text-white" : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <FileText className="w-4 h-4" /> Audit Logs ({auditLogs.length})
        </button>
      </div>

      {tab === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-subtle space-y-4 text-xs"
          >
            <h3 className="text-base font-bold text-slate-900">Administrator Profile</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={profileForm.displayName}
                  onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email (Permanent)</label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ""}
                  className="w-full p-2.5 border border-slate-200 rounded-xl bg-slate-50 text-slate-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={profileForm.phoneNumber}
                  onChange={(e) => setProfileForm({ ...profileForm, phoneNumber: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Location</label>
                <input
                  type="text"
                  value={profileForm.location}
                  onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Role &amp; Bio</label>
              <textarea
                rows={3}
                value={profileForm.bio}
                onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold"
              >
                Save Admin Profile
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-subtle space-y-4 text-xs h-fit">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-purple-600" /> Account Management
            </h3>
            <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl space-y-1">
              <div className="font-bold text-purple-900">Role: Platform Admin</div>
              <div className="text-[11px] text-purple-700 font-mono truncate">UID: {user?.uid}</div>
            </div>
            <button
              type="button"
              onClick={handleSendPasswordReset}
              className="w-full py-2.5 px-4 border border-slate-200 hover:bg-slate-50 rounded-xl font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5"
            >
              <KeyRound className="w-4 h-4 text-primary" /> Send Password Reset Email
            </button>
          </div>
        </div>
      )}

      {tab === "config" && (
        <form
          onSubmit={handleSaveConfig}
          className="bg-white rounded-2xl p-6 border border-slate-200 shadow-subtle space-y-4 text-xs max-w-3xl"
        >
          <h3 className="text-base font-bold text-slate-900">Platform Governance Configuration</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Platform Name</label>
              <input
                type="text"
                value={configForm.platformName || ""}
                onChange={(e) => setConfigForm({ ...configForm, platformName: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Support Email</label>
              <input
                type="email"
                value={configForm.supportEmail || ""}
                onChange={(e) => setConfigForm({ ...configForm, supportEmail: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Max Hours per Session</label>
              <input
                type="number"
                min={1}
                max={24}
                value={configForm.maxHoursPerSession || 24}
                onChange={(e) =>
                  setConfigForm({ ...configForm, maxHoursPerSession: Number(e.target.value) })
                }
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Certificate Registry Label</label>
              <input
                type="text"
                value={configForm.certificateIssuerName || ""}
                onChange={(e) =>
                  setConfigForm({ ...configForm, certificateIssuerName: e.target.value })
                }
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={configForm.requireNgoApproval !== false}
                onChange={(e) =>
                  setConfigForm({ ...configForm, requireNgoApproval: e.target.checked })
                }
              />
              Require Admin approval before NGOs can publish events
            </label>
            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(configForm.requireEventApproval)}
                onChange={(e) =>
                  setConfigForm({ ...configForm, requireEventApproval: e.target.checked })
                }
              />
              Require Admin approval for newly created NGO events
            </label>
            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={configForm.allowPublicRegistrations !== false}
                onChange={(e) =>
                  setConfigForm({ ...configForm, allowPublicRegistrations: e.target.checked })
                }
              />
              Allow volunteers to register for open events
            </label>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold"
            >
              Save Platform Configuration
            </button>
          </div>
        </form>
      )}

      {tab === "audit" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-subtle">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={logSearch}
                onChange={(e) => {
                  setLogSearch(e.target.value);
                  setLogPage(1);
                }}
                placeholder="Filter audit logs by action, actor, or target..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
            {logsLoading ? (
              <div className="p-10 text-center text-xs text-slate-400">Loading audit logs...</div>
            ) : filteredLogs.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-400">
                No audit log entries recorded yet. Admin and NGO actions are logged automatically.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                    <tr>
                      <th className="py-3 px-5">Timestamp</th>
                      <th className="py-3 px-5">Actor</th>
                      <th className="py-3 px-5">Action</th>
                      <th className="py-3 px-5">Target</th>
                      <th className="py-3 px-5">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-5 text-[11px] text-slate-500 whitespace-nowrap">
                          {log.timestamp ? new Date(log.timestamp).toLocaleString() : "—"}
                        </td>
                        <td className="py-3 px-5">
                          <span className="font-bold text-slate-900">{log.actorName}</span>
                          <span className="ml-1.5 text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                            {log.actorRole}
                          </span>
                        </td>
                        <td className="py-3 px-5 font-mono text-[11px] font-bold text-indigo-800">
                          {log.action}
                        </td>
                        <td className="py-3 px-5 text-slate-700 font-medium">
                          {log.targetName || log.targetId || log.targetType}
                        </td>
                        <td className="py-3 px-5 text-slate-500 max-w-xs truncate">{log.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination
              currentPage={logPage}
              totalItems={filteredLogs.length}
              pageSize={PAGE_SIZE}
              onPageChange={setLogPage}
            />
          </div>
        </div>
      )}
    </div>
  );
}
