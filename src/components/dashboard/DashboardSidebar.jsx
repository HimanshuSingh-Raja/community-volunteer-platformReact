"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  useRealtimeEventRegistrations,
  useRealtimeCertificateApplications,
  useRealtimeCertificates,
  useRealtimeNgos,
} from "@/hooks/useRealtime";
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
  ClipboardList,
  Globe,
  Settings,
} from "lucide-react";

export default function DashboardSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, role, ngo, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const { registrations } = useRealtimeEventRegistrations({
    all: role === "admin",
    ngoId: role === "ngo" ? ngo?.id : undefined,
  });
  const { certificateApplications } = useRealtimeCertificateApplications({
    all: role === "admin",
  });
  const { certificates: myCerts } = useRealtimeCertificates(
    role === "volunteer" ? user?.uid : undefined
  );
  const { ngos } = useRealtimeNgos();

  if (!user) return null;

  const pendingApps =
    role === "ngo"
      ? registrations.filter((r) => r.status === "Pending").length
      : 0;

  const pendingRegistrationsCount =
    role === "admin"
      ? registrations.filter((r) => r.status === "Pending").length
      : 0;

  const pendingCertRequestsCount =
    role === "admin"
      ? certificateApplications.filter((c) => c.status === "Pending").length
      : 0;

  const pendingNgos =
    role === "admin"
      ? ngos.filter((n) => n.status === "pending").length
      : 0;

  const myCertificatesCount = role === "volunteer" ? myCerts.length : 0;

  const volunteerLinks = [
    { href: "/dashboard/volunteer", label: "Dashboard Overview", icon: LayoutDashboard },
    { href: "/opportunities", label: "Available Opportunities", icon: Compass },
    { href: "/dashboard/volunteer/history", label: "Hours & Attendance", icon: Clock },
    {
      href: "/dashboard/volunteer/certificates",
      label: "My Certificates",
      icon: Award,
      badge: myCertificatesCount,
    },
    { href: "/dashboard/volunteer/profile", label: "My Profile & Skills", icon: User },
  ];

  const ngoLinks = [
    { href: "/dashboard/ngo", label: "NGO Overview", icon: LayoutDashboard },
    { href: "/dashboard/ngo/events", label: "Manage Events", icon: Calendar },
    { href: "/dashboard/ngo/events/new", label: "Create New Event", icon: PlusCircle },
    {
      href: "/dashboard/ngo/applications",
      label: "Volunteer Applications",
      icon: Users,
      badge: pendingApps,
    },
    { href: "/dashboard/ngo/attendance", label: "Time & Attendance", icon: CheckCircle },
    { href: "/dashboard/ngo/certificates", label: "Certificates", icon: Award },
    { href: "/dashboard/ngo/profile", label: "Organization Profile", icon: Building2 },
  ];

  const adminLinks = [
    { href: "/dashboard/admin", label: "Platform Overview", icon: BarChart3 },
    {
      href: "/dashboard/admin/ngos",
      label: "NGO Management",
      icon: ShieldCheck,
      badge: pendingNgos,
    },
    { href: "/dashboard/admin/users", label: "Volunteers & Users", icon: Users },
    { href: "/dashboard/admin/events", label: "Event Management", icon: Calendar },
    {
      href: "/dashboard/admin/registrations",
      label: "Event Registrations",
      icon: ClipboardList,
      badge: pendingRegistrationsCount,
    },
    {
      href: "/dashboard/admin/certificates",
      label: "Certificates",
      icon: FileCheck2,
      badge: pendingCertRequestsCount,
    },
    { href: "/dashboard/admin/website", label: "Website & CMS", icon: Globe },
    { href: "/dashboard/admin/settings", label: "Settings & Audit Logs", icon: Settings },
  ];

  const links =
    role === "admin" ? adminLinks : role === "ngo" ? ngoLinks : volunteerLinks;

  const handleLogout = async () => {
    await logout();
    router.push("/auth/login");
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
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
                  ? "bg-indigo-500"
                  : "bg-teal-500"
              }`}
            />
            <span className="text-[11px] font-semibold text-slate-500 capitalize tracking-wide">
              {role} Account
            </span>
          </div>
        </div>
      </div>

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
                  ? "bg-primary text-white shadow-sm shadow-indigo-900/10"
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
                    isActive ? "text-indigo-200" : "text-slate-300 opacity-60"
                  }`}
                />
              </div>
            </Link>
          );
        })}
      </div>

      <div className="p-3 border-t border-slate-100 space-y-1">
        <Link
          href="/"
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          <Compass className="w-4 h-4 text-slate-400" />
          Back to Public Site
        </Link>
        <button
          onClick={handleLogout}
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

      <aside className="hidden lg:block w-64 shrink-0 self-stretch sticky top-16 h-[calc(100vh-4rem)]">
        {sidebarContent}
      </aside>
    </>
  );
}
