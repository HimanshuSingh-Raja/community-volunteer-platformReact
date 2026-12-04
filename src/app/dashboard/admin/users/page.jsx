"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  useRealtimeUsers,
  useRealtimeEventRegistrations,
  useRealtimeVolunteerHours,
  useRealtimeCertificates,
} from "@/hooks/useRealtime";
import { firestoreUsers, firestoreAuditLogs } from "@/lib/firestoreService";
import { downloadCertificateAsPDF } from "@/lib/pdfGenerator";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import Pagination from "@/components/common/Pagination";
import {
  Search,
  UserX,
  UserCheck,
  Check,
  Eye,
  X,
  Clock,
  Award,
  Calendar,
  Download,
  MapPin,
  Phone,
  Mail,
} from "lucide-react";

const PAGE_SIZE = 10;

export default function AdminUsersPage() {
  const { user: currentAdmin } = useAuth();
  const { users, loading } = useRealtimeUsers({ enabled: true });
  const { registrations } = useRealtimeEventRegistrations({ all: true });
  const { hoursList } = useRealtimeVolunteerHours(undefined, { all: true });
  const { certificates } = useRealtimeCertificates(undefined, undefined, true);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [toastMsg, setToastMsg] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleToggleStatus = async (targetUser) => {
    const nextStatus = targetUser.status === "suspended" ? "active" : "suspended";
    await firestoreUsers.updateStatus(targetUser.uid, nextStatus);
    await firestoreAuditLogs.log({
      actorId: currentAdmin?.uid,
      actorName: currentAdmin?.displayName,
      actorRole: "admin",
      action: nextStatus === "suspended" ? "USER_SUSPENDED" : "USER_ACTIVATED",
      targetType: "user",
      targetId: targetUser.uid,
      targetName: targetUser.displayName || targetUser.email,
      details: `Account status changed to ${nextStatus}`,
    });
    setConfirmState(null);
    showToast(`User "${targetUser.displayName}" status set to ${nextStatus.toUpperCase()}.`);
  };

  const handleRoleChange = async (targetUser, newRole) => {
    await firestoreUsers.updateRole(targetUser.uid, newRole);
    await firestoreAuditLogs.log({
      actorId: currentAdmin?.uid,
      actorName: currentAdmin?.displayName,
      actorRole: "admin",
      action: "USER_ROLE_CHANGED",
      targetType: "user",
      targetId: targetUser.uid,
      targetName: targetUser.displayName || targetUser.email,
      details: `Changed role from ${targetUser.role} to ${newRole}`,
    });
    showToast(`Updated ${targetUser.displayName}'s role to ${newRole.toUpperCase()}.`);
  };

  const getVolunteerHoursTotal = (uid) => {
    return hoursList
      .filter((h) => h.volunteerId === uid && h.isVerified)
      .reduce((acc, h) => acc + (Number(h.hours) || 0), 0);
  };

  const filtered = useMemo(() => {
    return users.filter((u) => {
      const matchRole = roleFilter === "All" || u.role === roleFilter;
      const isSuspended = u.status === "suspended" || u.isActive === false;
      const matchStatus =
        statusFilter === "All" ||
        (statusFilter === "suspended" ? isSuspended : !isSuspended);
      const q = search.toLowerCase();
      const matchSearch =
        q === "" ||
        (u.displayName || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.location || "").toLowerCase().includes(q);
      return matchRole && matchStatus && matchSearch;
    });
  }, [users, roleFilter, statusFilter, search]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const selectedProfileData = useMemo(() => {
    if (!selectedUser) return null;
    const userRegs = registrations.filter((r) => r.volunteerId === selectedUser.uid);
    const userHours = hoursList.filter((h) => h.volunteerId === selectedUser.uid);
    const userCerts = certificates.filter((c) => c.volunteerId === selectedUser.uid);
    const totalHours = userHours
      .filter((h) => h.isVerified)
      .reduce((acc, h) => acc + (Number(h.hours) || 0), 0);
    return { userRegs, userHours, userCerts, totalHours };
  }, [selectedUser, registrations, hoursList, certificates]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Volunteer &amp; User Management
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Inspect volunteer profiles, registered events, verified hours, certificates, roles, and account statuses.
        </p>
      </div>

      {toastMsg && (
        <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-800 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 text-indigo-600" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-subtle grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-6 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by user name, email, or location..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-primary text-slate-800"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
          >
            <option value="All">All Roles ({users.length})</option>
            <option value="volunteer">Volunteers</option>
            <option value="ngo">NGO Managers</option>
            <option value="admin">Administrators</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
          >
            <option value="All">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended Only</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-subtle overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading users...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">No users matched your filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-6">User Profile</th>
                  <th className="py-3 px-6">Role</th>
                  <th className="py-3 px-6">Location</th>
                  <th className="py-3 px-6">Verified Hours</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.map((u) => {
                  const isSuspended = u.status === "suspended" || u.isActive === false;
                  const totalHrs = getVolunteerHoursTotal(u.uid);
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
                            <div className="font-bold text-slate-900">{u.displayName || "User"}</div>
                            <div className="text-[11px] text-slate-400">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        {u.uid === currentAdmin?.uid ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-purple-100 text-purple-800">
                            {u.role} (You)
                          </span>
                        ) : (
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u, e.target.value)}
                            className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-700"
                          >
                            <option value="volunteer">volunteer</option>
                            <option value="ngo">ngo</option>
                            <option value="admin">admin</option>
                          </select>
                        )}
                      </td>
                      <td className="py-4 px-6 text-slate-600">{u.location || "—"}</td>
                      <td className="py-4 px-6 font-semibold text-slate-800">
                        {u.role === "volunteer" ? `${totalHrs} Hours` : "N/A"}
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            isSuspended ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {isSuspended ? "Suspended" : "Active"}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedUser(u)}
                            className="px-2.5 py-1.5 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" /> Inspect
                          </button>
                          {u.uid !== currentAdmin?.uid && (
                            <button
                              onClick={() =>
                                setConfirmState({
                                  title: isSuspended ? "Activate Account" : "Suspend Account",
                                  message: `${
                                    isSuspended ? "Restore access for" : "Suspend"
                                  } ${u.displayName || u.email}?`,
                                  variant: isSuspended ? "primary" : "danger",
                                  onConfirm: () => handleToggleStatus(u),
                                })
                              }
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${
                                isSuspended
                                  ? "bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-300"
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
          currentPage={page}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      {/* Volunteer / User Detail Inspector Modal */}
      {selectedUser && selectedProfileData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-100 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <img
                  src={
                    selectedUser.photoURL ||
                    "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"
                  }
                  alt={selectedUser.displayName}
                  className="w-12 h-12 rounded-2xl object-cover border border-slate-200"
                />
                <div>
                  <h3 className="text-base font-bold text-slate-900">{selectedUser.displayName}</h3>
                  <div className="flex flex-wrap gap-3 text-[11px] text-slate-500 mt-0.5">
                    <span className="flex items-center gap-1">
                      <Mail className="w-3 h-3" /> {selectedUser.email}
                    </span>
                    {selectedUser.phoneNumber && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {selectedUser.phoneNumber}
                      </span>
                    )}
                    {selectedUser.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {selectedUser.location}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <button onClick={() => setSelectedUser(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedUser.bio && (
              <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                {selectedUser.bio}
              </p>
            )}

            {selectedUser.skills?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedUser.skills.map((s, i) => (
                  <span key={i} className="text-[11px] bg-indigo-50 text-indigo-800 px-2.5 py-0.5 rounded-full font-semibold">
                    {s}
                  </span>
                ))}
              </div>
            )}

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 bg-slate-50 rounded-xl">
                <div className="text-lg font-extrabold text-slate-900">{selectedProfileData.userRegs.length}</div>
                <div className="text-[11px] text-slate-500">Registered Events</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <div className="text-lg font-extrabold text-primary">{selectedProfileData.totalHours}</div>
                <div className="text-[11px] text-slate-500">Completed Hours</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <div className="text-lg font-extrabold text-purple-700">{selectedProfileData.userCerts.length}</div>
                <div className="text-[11px] text-slate-500">Certificates</div>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-primary" /> Registered Events
              </h4>
              {selectedProfileData.userRegs.length === 0 ? (
                <p className="text-xs text-slate-400">No event registrations found.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl text-xs">
                  {selectedProfileData.userRegs.map((r) => (
                    <div key={r.id} className="p-3 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-slate-900">{r.eventName}</div>
                        <div className="text-[11px] text-slate-500">{r.ngoName}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-800">
                        {r.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-accent" /> Completed Volunteering Hours
              </h4>
              {selectedProfileData.userHours.length === 0 ? (
                <p className="text-xs text-slate-400">No verified hour entries yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl text-xs">
                  {selectedProfileData.userHours.map((h) => (
                    <div key={h.id} className="p-3 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-slate-900">{h.eventTitle}</div>
                        <div className="text-[11px] text-slate-500">{h.date} · Verified by {h.verifiedBy}</div>
                      </div>
                      <span className="font-bold text-primary">+{h.hours} hrs</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-purple-600" /> Issued Certificates
              </h4>
              {selectedProfileData.userCerts.length === 0 ? (
                <p className="text-xs text-slate-400">No certificates issued yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl text-xs">
                  {selectedProfileData.userCerts.map((c) => (
                    <div key={c.id} className="p-3 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-slate-900">{c.certificateName || c.eventName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{c.id} · {c.status}</div>
                      </div>
                      <button
                        onClick={() => downloadCertificateAsPDF(c)}
                        className="px-2.5 py-1 bg-primary text-white rounded-lg text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" /> PDF
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmVariant={confirmState?.variant}
        onConfirm={confirmState?.onConfirm}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
