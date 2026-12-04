"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import GoogleAuthButton from "@/components/common/GoogleAuthButton";
import GoogleRoleModal from "@/components/common/GoogleRoleModal";
import {
  Heart,
  Lock,
  Mail,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const {
    login,
    loginWithGoogle,
    completeGoogleRegistration,
    pendingGoogleUser,
    setPendingGoogleUser,
  } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);

  const redirectByRole = (userRole) => {
    if (userRole === "admin") router.push("/dashboard/admin");
    else if (userRole === "ngo") router.push("/dashboard/ngo");
    else if (userRole === "volunteer") router.push("/dashboard/volunteer");
    else router.push("/");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    const res = await login(email, password);
    setLoading(false);

    if (res.success && res.user) {
      redirectByRole(res.user.role);
    } else if (res.success) {
      router.push("/dashboard/volunteer");
    } else {
      setError(res.error || "Failed to sign in. Please verify your credentials.");
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);

    const res = await loginWithGoogle();
    setGoogleLoading(false);

    if (!res.success) {
      setError(res.error || "Google Authentication failed. Please try again.");
      return;
    }

    if (res.isNewUser && res.pendingUser) {
      setIsRoleModalOpen(true);
    } else if (res.user) {
      redirectByRole(res.user.role);
    }
  };

  const handleCompleteGoogleRole = async (role, extraData) => {
    const res = await completeGoogleRegistration(role, extraData);
    if (res.success && res.user) {
      setIsRoleModalOpen(false);
      redirectByRole(res.user.role);
    } else {
      setError(res.error || "Failed to complete account registration.");
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-neutral-bg">
      <div className="max-w-md w-full space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2 group">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-md">
              <Heart className="w-5 h-5 fill-white" />
            </div>
            <span className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Impact<span className="text-primary">Bridge</span>
            </span>
          </Link>
          <h2 className="text-2xl font-bold text-slate-900">Sign in to your account</h2>
          <p className="text-xs text-slate-500">
            Role-based access for Volunteers, NGOs, and Platform Administrators.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-subtle border border-slate-200 space-y-5">
          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-start gap-2.5 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <GoogleAuthButton
            onClick={handleGoogleSignIn}
            loading={googleLoading}
            text="Continue with Google"
          />

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-slate-200" />
            <span className="flex-shrink mx-3 text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
              or sign in with email
            </span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@organization.org"
                  className="w-full text-xs pl-9 pr-3 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">Password</label>
                <Link
                  href="/auth/forgot-password"
                  className="text-[11px] text-primary hover:underline font-semibold"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-xs pl-9 pr-9 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 focus:outline-none"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <span>Authenticating with Firebase...</span>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
              <span>Protected by Firebase Auth &amp; Server RBAC</span>
            </div>

            <div className="text-center pt-1">
              <span className="text-xs text-slate-500">Don&apos;t have an account? </span>
              <Link
                href="/auth/signup"
                className="text-xs font-bold text-primary hover:underline"
              >
                Create one now
              </Link>
            </div>
          </form>
        </div>
      </div>

      {pendingGoogleUser && (
        <GoogleRoleModal
          isOpen={isRoleModalOpen}
          googleUser={pendingGoogleUser}
          onComplete={handleCompleteGoogleRole}
          onCancel={() => {
            setIsRoleModalOpen(false);
            setPendingGoogleUser(null);
          }}
        />
      )}
    </div>
  );
}
