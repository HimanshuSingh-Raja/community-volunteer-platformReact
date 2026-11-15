"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth, PendingGoogleUser } from "@/context/AuthContext";
import GoogleAuthButton from "@/components/common/GoogleAuthButton";
import GoogleRoleModal from "@/components/common/GoogleRoleModal";
import {
  Heart,
  Lock,
  Mail,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Building2,
  User,
  Eye,
  EyeOff,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const {
    login,
    quickSwitchRole,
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
  const [error, setError] = useState<string | null>(null);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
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
      const userRole = res.user.role;
      if (userRole === "admin") {
        router.push("/dashboard/admin");
      } else if (userRole === "ngo") {
        router.push("/dashboard/ngo");
      } else if (userRole === "volunteer") {
        router.push("/dashboard/volunteer");
      } else {
        router.push("/");
      }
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
      // Existing Google user: Redirect based on retrieved role without overwriting
      if (res.user.role === "admin") {
        router.push("/dashboard/admin");
      } else if (res.user.role === "ngo") {
        router.push("/dashboard/ngo");
      } else {
        router.push("/dashboard/volunteer");
      }
    }
  };

  const handleCompleteGoogleRole = async (
    role: "volunteer" | "ngo",
    extraData: any
  ) => {
    const res = await completeGoogleRegistration(role, extraData);
    if (res.success && res.user) {
      setIsRoleModalOpen(false);
      if (role === "ngo") {
        router.push("/dashboard/ngo");
      } else {
        router.push("/dashboard/volunteer");
      }
    } else {
      setError(res.error || "Failed to complete account registration.");
    }
  };

  const handleDemoLogin = (targetRole: "volunteer" | "ngo" | "admin") => {
    if (process.env.NODE_ENV === "production") {
      console.warn("Security Policy: Demo quick login is disabled in production.");
      return;
    }
    quickSwitchRole(targetRole);
    if (targetRole === "admin") router.push("/dashboard/admin");
    else if (targetRole === "ngo") router.push("/dashboard/ngo");
    else router.push("/dashboard/volunteer");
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
            Welcome back! Continue with Google or sign in with your credentials.
          </p>
        </div>

        {/* 1-Click Demo Testing Box (Development / Academic Evaluation Only) */}
        {process.env.NODE_ENV !== "production" && (
          <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-emerald-900 font-bold">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> 1-Click Demo Login
              </span>
              <span className="text-[10px] text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                Testing Mode
              </span>
            </div>
            <p className="text-[11px] text-slate-600">
              Click any role to test its specific features, permissions, and dashboards:
            </p>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleDemoLogin("volunteer")}
                className="py-2 px-2 bg-white hover:bg-emerald-100/60 border border-emerald-300 rounded-xl text-xs font-semibold text-emerald-900 flex flex-col items-center gap-1 transition-all shadow-subtle"
              >
                <User className="w-4 h-4 text-accent" />
                <span>Volunteer</span>
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin("ngo")}
                className="py-2 px-2 bg-white hover:bg-emerald-100/60 border border-emerald-300 rounded-xl text-xs font-semibold text-emerald-900 flex flex-col items-center gap-1 transition-all shadow-subtle"
              >
                <Building2 className="w-4 h-4 text-primary" />
                <span>NGO Admin</span>
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin("admin")}
                className="py-2 px-2 bg-white hover:bg-purple-100/60 border border-purple-300 rounded-xl text-xs font-semibold text-purple-900 flex flex-col items-center gap-1 transition-all shadow-subtle"
              >
                <ShieldCheck className="w-4 h-4 text-purple-600" />
                <span>Super Admin</span>
              </button>
            </div>
          </div>
        )}

        {/* Main Card */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-subtle border border-slate-200 space-y-5">
          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-start gap-2.5 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Continue with Google Button */}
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
                  placeholder="volunteer@community.org"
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

            <div className="text-center pt-2">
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

      {/* Role Selection Modal for New Google Users */}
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
