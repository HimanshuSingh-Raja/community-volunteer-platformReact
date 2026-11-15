"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { store } from "@/lib/store";
import {
  LayoutDashboard,
  Calendar,
  Clock,
  Award,
  User,
  Building2,
  Users,
  CheckCircle,
  PlusCircle,
  FileCheck2,
  ShieldCheck,
  BarChart3,
  LogOut,
  ChevronRight,
  Menu,
  X,
  Compass,
} from "lucide-react";

export default function DashboardSidebar() {
  const pathname = usePathname();
  const { user, role, ngo, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  // Compute live badges
  const pendingApps = role === "ngo" && ngo
    ? store.getNgoApplications(ngo.id).filter((a) => a.status === "pending").length
    : 0;

  const pendingNgos = role === "admin"
    ? store.getNgos().filter((n) => n.status === "pending").length
    : 0;

  const myCertificatesCount = role === "volunteer"
    ? store.getVolunteerCertificates(user.uid).length
    : 0;

  const volunteerLinks = [
    { href: "/dashboard/volunteer", label: "Dashboard Overview", icon: LayoutDashboard },
    { href: "/opportunities", label: "Explore Opportunities", icon: Compass },
    { href: "/dashboard/volunteer/history", label: "Hours & History", icon: Clock },
    { href: "/dashboard/volunteer/certificates", label: "My Certificates", icon: Award, badge: myCertificatesCount },
    { href: "/dashboard/volunteer/profile", label: "My Profile & Skills", icon: User },
  ];

  const ngoLinks = [
    { href: "/dashboard/ngo", label: "NGO Overview", icon: LayoutDashboard },
    { href: "/dashboard/ngo/events", label: "Manage Events", icon: Calendar },
    { href: "/dashboard/ngo/events/new", label: "Create New Event", icon: PlusCircle },
    { href: "/dashboard/ngo/applications", label: "Volunteer Applications", icon: Users, badge: pendingApps },
    { href: "/dashboard/ngo/attendance", label: "Attendance & Hours", icon: CheckCircle },
    { href: "/dashboard/ngo/certificates", label: "Issue Certificates", icon: Award },
    { href: "/dashboard/ngo/profile", label: "Organization Profile", icon: Building2 },
  ];

  const adminLinks = [
    { href: "/dashboard/admin", label: "Platform Overview", icon: BarChart3 },
    { href: "/dashboard/admin/ngos", label: "NGO Approvals", icon: ShieldCheck, badge: pendingNgos },
    { href: "/dashboard/admin/users", label: "User Management", icon: Users },
    { href: "/dashboard/admin/events", label: "All Activities", icon: Calendar },
    { href: "/dashboard/admin/certificates", label: "Certificate Audits", icon: FileCheck2 },
  ];

  const links =
    role === "admin"
      ? adminLinks
      : role === "ngo"
      ? ngoLinks
      : volunteerLinks;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* User Mini Profile Header */}
      <div className="p-4 border-b border-slate-100 flex items-center gap-3">
        <img
          src={
            user.photoURL ||
            "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80"
          }
          alt={user.displayName}
          className="w-10 h-10 rounded-xl object-cover border border-slate-200 shadow-sm"
        />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-slate-900 truncate">
            {role === "ngo" && ngo ? ngo.name : user.displayName}
          </p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                role === "admin"
                  ? "bg-purple-500"
                  : role === "ngo"
                  ? "bg-emerald-500"
                  : "bg-orange-500"
              }`}
            />
            <span className="text-[11px] font-semibold text-slate-500 capitalize tracking-wide">
              {role} Account
            </span>
          </div>
        </div>
      </div>

      {/* Navigation List */}
      <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {links.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                isActive
                  ? "bg-primary text-white shadow-sm shadow-emerald-900/10"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-slate-500"}`} />
                <span>{item.label}</span>
              </div>
              <div className="flex items-center gap-1">
                {Boolean(item.badge && item.badge > 0) && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive ? "bg-white text-primary" : "bg-accent text-white"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
                <ChevronRight
                  className={`w-3.5 h-3.5 ${
                    isActive ? "text-emerald-200" : "text-slate-300 opacity-60"
                  }`}
                />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Bottom Actions */}
      <div className="p-3 border-t border-slate-100 space-y-1">
        <Link
          href="/"
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          <Compass className="w-4 h-4 text-slate-400" />
          Back to Public Site
        </Link>
        <button
          onClick={logout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors"
        >
          <LogOut className="w-4 h-4 text-rose-500" />
          Log Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Drawer Trigger Bar */}
      <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-900 capitalize">{role} Portal</span>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[80vw] h-full shadow-2xl z-10">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 self-stretch sticky top-16 h-[calc(100vh-4rem)]">
        {sidebarContent}
      </aside>
    </>
  );
}
