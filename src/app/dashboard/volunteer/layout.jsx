"use client";

import React, { useState, useEffect } from "react";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { ShieldAlert, Lock, ArrowLeft } from "lucide-react";

export default function VolunteerDashboardLayout({ children }) {
  const { user, role, loading, verifyRoleAccess } = useAuth();
  const [verifying, setVerifying] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    let mounted = true;
    const check = async () => {
      if (loading) return;
      if (!user || (role !== "volunteer" && role !== "admin")) {
        if (mounted) {
          setIsAuthorized(false);
          setVerifying(false);
        }
        return;
      }
      const ok = await verifyRoleAccess(["volunteer", "admin"]);
      if (mounted) {
        setIsAuthorized(ok);
        setVerifying(false);
      }
    };
    check();
    return () => {
      mounted = false;
    };
  }, [user, role, loading, verifyRoleAccess]);

  if (loading || verifying) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl border border-slate-200 shadow-elevated text-center space-y-4">
        <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900">Volunteer Sign-In Required</h2>
        <p className="text-xs text-slate-600">
          Please sign in to access your volunteer profile, certified hours, and official credentials.
        </p>
        <div className="pt-2">
          <Link
            href="/auth/login"
            className="inline-block px-5 py-2.5 bg-primary hover:bg-primary-dark text-white text-xs font-semibold rounded-xl shadow-sm"
          >
            Sign In to Volunteer Portal
          </Link>
        </div>
      </div>
    );
  }

  if ((role !== "volunteer" && role !== "admin") || !isAuthorized) {
    return (
      <div className="max-w-lg mx-auto my-20 p-8 bg-white rounded-3xl border border-rose-200 shadow-elevated text-center space-y-4">
        <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900">403 – Volunteer Portal Access Required</h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          This portal is designed for individual volunteers. You are currently signed in as{" "}
          <strong className="capitalize text-slate-800">{role}</strong>.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <Link
            href="/dashboard/ngo"
            className="px-4 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-dark inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Go to NGO Dashboard
          </Link>
          <Link
            href="/auth/login"
            className="px-4 py-2.5 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50"
          >
            Switch Account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100vh-4rem)] bg-neutral-bg">
      <DashboardSidebar />
      <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl overflow-x-hidden">{children}</div>
    </div>
  );
}
