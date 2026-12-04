"use client";

import React, { useState, useEffect } from "react";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { ShieldAlert, Lock, ArrowLeft } from "lucide-react";

export default function AdminDashboardLayout({ children }) {
  const { user, role, loading, verifyAdminAccess } = useAuth();
  const [verifyingAdmin, setVerifyingAdmin] = useState(true);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);

  useEffect(() => {
    let mounted = true;
    const checkAdmin = async () => {
      if (loading) return;
      if (!user || role !== "admin") {
        if (mounted) {
          setIsAuthorizedAdmin(false);
          setVerifyingAdmin(false);
        }
        return;
      }
      setVerifyingAdmin(true);
      const verified = await verifyAdminAccess();
      if (mounted) {
        setIsAuthorizedAdmin(verified);
        setVerifyingAdmin(false);
      }
    };
    checkAdmin();
    return () => {
      mounted = false;
    };
  }, [user, role, loading, verifyAdminAccess]);

  if (loading || verifyingAdmin) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Verifying administrator authorization...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl border border-slate-200 shadow-elevated text-center space-y-4">
        <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900">Administrator Access Required</h2>
        <p className="text-xs text-slate-600">
          Please sign in with authorized administrator credentials to access platform governance tools.
        </p>
        <div className="pt-2">
          <Link
            href="/auth/login"
            className="inline-block px-5 py-2.5 bg-primary hover:bg-primary-dark text-white text-xs font-semibold rounded-xl shadow-sm transition-colors"
          >
            Sign In with Admin Account
          </Link>
        </div>
      </div>
    );
  }

  // Strict Authorization Guard: Verified against Firebase Auth + Firestore user role
  if (role !== "admin" || !isAuthorizedAdmin) {
    return (
      <div className="max-w-lg mx-auto my-20 p-8 bg-white rounded-3xl border border-rose-200 shadow-elevated text-center space-y-4">
        <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900">403 – Access Denied</h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          Administrator privileges verified by Firebase Authentication &amp; Firestore are strictly required to view this area.
          Your current session is authenticated as <strong className="capitalize text-slate-800">{role || "unauthorized"}</strong>.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <Link
            href={role === "ngo" ? "/dashboard/ngo" : "/dashboard/volunteer"}
            className="px-4 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-dark transition-colors inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Return to My Dashboard
          </Link>
          <Link
            href="/auth/login"
            className="px-4 py-2.5 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 transition-colors"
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
      <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl overflow-x-hidden">
        {children}
      </div>
    </div>
  );
}
