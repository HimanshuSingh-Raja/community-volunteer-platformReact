"use client";

import React, { useState, useEffect } from "react";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { ShieldAlert, Lock, ArrowLeft, Ban } from "lucide-react";

export default function NgoDashboardLayout({ children }) {
  const { user, role, ngo, loading, verifyRoleAccess } = useAuth();
  const [verifying, setVerifying] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    let mounted = true;
    const check = async () => {
      if (loading) return;
      if (!user || (role !== "ngo" && role !== "admin")) {
        if (mounted) {
          setIsAuthorized(false);
          setVerifying(false);
        }
        return;
      }
      const ok = await verifyRoleAccess(["ngo", "admin"]);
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
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Verifying NGO authorization...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl border border-slate-200 shadow-elevated text-center space-y-4">
        <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900">NGO Sign-In Required</h2>
        <p className="text-xs text-slate-600">
          Please sign in with your registered Non-Profit Organization account to access this portal.
        </p>
        <div className="pt-2">
          <Link
            href="/auth/login"
            className="inline-block px-5 py-2.5 bg-primary hover:bg-primary-dark text-white text-xs font-semibold rounded-xl shadow-sm transition-colors"
          >
            Sign In with NGO Account
          </Link>
        </div>
      </div>
    );
  }

  if ((role !== "ngo" && role !== "admin") || !isAuthorized) {
    return (
      <div className="max-w-lg mx-auto my-20 p-8 bg-white rounded-3xl border border-rose-200 shadow-elevated text-center space-y-4">
        <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900">403 – Organization Access Required</h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          This portal is reserved exclusively for verified Non-Profit Organization managers.
          Your current account is authenticated as <strong className="capitalize text-slate-800">{role || "unauthorized"}</strong>.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <Link
            href="/dashboard/volunteer"
            className="px-4 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-dark transition-colors inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> Go to Volunteer Dashboard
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
        {ngo && ngo.status === "pending" && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-300 rounded-2xl flex items-start gap-3 text-xs text-amber-900">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold block">Organization Verification Pending</strong>
              <span>
                Your registration for <strong>{ngo.name}</strong> is awaiting platform administrator approval.
                Publishing events, approving registrations, verifying hours, and issuing certificates unlock once approved.
              </span>
            </div>
          </div>
        )}

        {ngo && (ngo.status === "suspended" || ngo.status === "rejected") && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-300 rounded-2xl flex items-start gap-3 text-xs text-rose-900">
            <Ban className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold block capitalize">Organization Account {ngo.status}</strong>
              <span>
                Your organization ({ngo.name}) is currently <strong>{ngo.status}</strong>. Please contact platform administrators for assistance.
              </span>
            </div>
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
