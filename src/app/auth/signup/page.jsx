"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import GoogleAuthButton from "@/components/common/GoogleAuthButton";
import GoogleRoleModal from "@/components/common/GoogleRoleModal";
import {
  Heart,
  User,
  Building2,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Check,
  ChevronDown,
} from "lucide-react";

export default function SignupPage() {
  const router = useRouter();
  const {
    signup,
    loginWithGoogle,
    completeGoogleRegistration,
    pendingGoogleUser,
    setPendingGoogleUser,
  } = useAuth();

  const [role, setRole] = useState("volunteer");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [location, setLocation] = useState("San Francisco, CA");
  const [bio, setBio] = useState("");

  // Volunteer specific
  const [skills, setSkills] = useState("Teaching, First Aid, Community Outreach");

  // NGO specific
  const [ngoMission, setNgoMission] = useState("");
  const [ngoVision, setNgoVision] = useState("");
  const [ngoCauses, setNgoCauses] = useState(["Environment"]);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);

  // Password criteria & strength calculations
  const passwordMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>\-_=+]/.test(password);

  const passwordCriteriaCount = [
    passwordMinLength,
    hasUpper,
    hasLower,
    hasNumber,
    hasSpecial,
  ].filter(Boolean).length;

  const getPasswordStrength = () => {
    if (!password) return { label: "", color: "bg-slate-200", percent: 0, textClass: "" };
    if (password.length < 8) {
      return {
        label: "Too Short (Min 8 characters)",
        color: "bg-rose-500",
        percent: 25,
        textClass: "text-rose-600",
      };
    }
    if (passwordCriteriaCount <= 2) {
      return { label: "Weak", color: "bg-rose-500", percent: 40, textClass: "text-rose-600" };
    }
    if (passwordCriteriaCount === 3 || passwordCriteriaCount === 4) {
      return { label: "Medium", color: "bg-amber-500", percent: 70, textClass: "text-amber-600" };
    }
    return { label: "Strong", color: "bg-indigo-500", percent: 100, textClass: "text-indigo-600" };
  };

  const passwordStrength = getPasswordStrength();

  const availableCauses = [
    "Environment",
    "Education",
    "Healthcare",
    "Animal Welfare",
    "Community Development",
    "Elderly Care",
  ];

  const handleCauseToggle = (c) => {
    if (ngoCauses.includes(c)) {
      setNgoCauses(ngoCauses.filter((item) => item !== c));
    } else {
      setNgoCauses([...ngoCauses, c]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    // Form Validations
    if (!name.trim()) {
      setError(
        role === "ngo"
          ? "Organization Name cannot be empty. Please enter your organization name."
          : "Full Name cannot be empty. Please enter your name."
      );
      return;
    }

    if (name.trim().length < 2) {
      setError("Name must be at least 2 characters long.");
      return;
    }

    if (!email.trim() || !email.includes("@")) {
      setError("Please provide a valid email address.");
      return;
    }

    if (!gender) {
      setError(
        role === "ngo"
          ? "Please select the representative's gender."
          : "Please select your gender."
      );
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (!hasUpper || !hasLower || !hasNumber || !hasSpecial) {
      setError(
        "Password is not strong enough. It must contain at least 8 characters, including uppercase (A-Z), lowercase (a-z), numbers (0-9), and a special character (!@#$%^&*)."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please re-enter.");
      return;
    }

    setLoading(true);

    const extra = {
      phoneNumber: phone,
      phone,
      location,
      bio,
      gender,
    };

    if (role === "volunteer") {
      extra.skills = skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (role === "ngo") {
      extra.ngoData = {
        name,
        mission: ngoMission || "Empowering communities through active engagement.",
        vision: ngoVision || "A compassionate, resilient community for all.",
        causes: ngoCauses.length > 0 ? ngoCauses : ["Community Development"],
        location,
        city: location.split(",")[0]?.trim() || "San Francisco",
        contactPhone: phone || "+1 (555) 123-4567",
      };
    }

    const res = await signup(email, password, name, role, extra);
    setLoading(false);

    if (res.success) {
      if (role === "ngo") {
        router.push("/dashboard/ngo");
      } else {
        router.push("/dashboard/volunteer");
      }
    } else {
      setError(res.error || "Failed to create account. Please try again.");
    }
  };

  const handleGoogleSignUp = async () => {
    setError(null);
    setGoogleLoading(true);

    const res = await loginWithGoogle();
    setGoogleLoading(false);

    if (!res.success) {
      setError(res.error || "Google authentication failed. Please try again.");
      return;
    }

    if (res.isNewUser && res.pendingUser) {
      setIsRoleModalOpen(true);
    } else if (res.user) {
      // Existing user signed in via signup page
      if (res.user.role === "admin") {
        router.push("/dashboard/admin");
      } else if (res.user.role === "ngo") {
        router.push("/dashboard/ngo");
      } else {
        router.push("/dashboard/volunteer");
      }
    }
  };

  const handleCompleteGoogleRole = async (assignedRole, extraData) => {
    const res = await completeGoogleRegistration(assignedRole, extraData);
    if (res.success && res.user) {
      setIsRoleModalOpen(false);
      if (assignedRole === "ngo") {
        router.push("/dashboard/ngo");
      } else {
        router.push("/dashboard/volunteer");
      }
    } else {
      setError(res.error || "Failed to finalize account setup.");
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-neutral-bg">
      <div className="max-w-xl w-full space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2 group">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-md">
              <Heart className="w-5 h-5 fill-white" />
            </div>
            <span className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Impact<span className="text-primary">Bridge</span>
            </span>
          </Link>
          <h2 className="text-2xl font-bold text-slate-900">Create your account</h2>
          <p className="text-xs text-slate-500">
            Join the community platform to begin your volunteering or NGO journey.
          </p>
        </div>

        {/* Role Selection: Volunteer or NGO only. (Admin role cannot be selected) */}
        <div className="bg-slate-100 p-1.5 rounded-2xl grid grid-cols-2 gap-1 border border-slate-200">
          <button
            type="button"
            onClick={() => setRole("volunteer")}
            className={`py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
              role === "volunteer"
                ? "bg-white text-primary shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <User className="w-4 h-4" />
            I want to Volunteer
          </button>
          <button
            type="button"
            onClick={() => setRole("ngo")}
            className={`py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
              role === "ngo"
                ? "bg-white text-primary shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Building2 className="w-4 h-4" />
            I represent an NGO
          </button>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-subtle border border-slate-200 space-y-5">
          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-start gap-2.5 animate-in fade-in duration-150">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Continue with Google Button */}
          <GoogleAuthButton
            onClick={handleGoogleSignUp}
            loading={googleLoading}
            text="Sign up with Google"
          />

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-slate-200" />
            <span className="flex-shrink mx-3 text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
              or register with email
            </span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {role === "ngo" ? "Organization Name *" : "Full Name *"}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={role === "ngo" ? "e.g. Wildlife Guardians" : "e.g. Maya Chen"}
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contact@example.org"
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
            </div>

            {/* Phone & Gender */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number *
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {role === "ngo" ? "Representative Gender *" : "Gender *"}
                </label>
                <div className="relative">
                  <select
                    required
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl text-slate-800 bg-white focus:outline-none focus:border-primary appearance-none cursor-pointer"
                  >
                    <option value="" disabled>-- Select Gender * --</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Location (City, State)
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. San Francisco, CA"
                className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
              />
            </div>

            {/* Password & Confirm Password with Show/Hide */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password * (Min 8 characters)
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 chars, strong"
                    className="w-full text-xs pl-3 pr-9 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 focus:outline-none"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirm Password *
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full text-xs pl-3 pr-9 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 focus:outline-none"
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Password Strength Indicator & Checklist */}
            {password && (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2 animate-in fade-in duration-150">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">Password Strength:</span>
                  <span className={`font-bold ${passwordStrength.textClass}`}>
                    {passwordStrength.label}
                  </span>
                </div>

                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${passwordStrength.color}`}
                    style={{ width: `${passwordStrength.percent}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                  <div
                    className={`flex items-center gap-1.5 ${
                      passwordMinLength ? "text-indigo-700 font-medium" : "text-slate-500"
                    }`}
                  >
                    {passwordMinLength ? (
                      <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0 ml-1 mr-1" />
                    )}
                    <span>At least 8 characters</span>
                  </div>

                  <div
                    className={`flex items-center gap-1.5 ${
                      hasUpper && hasLower ? "text-indigo-700 font-medium" : "text-slate-500"
                    }`}
                  >
                    {hasUpper && hasLower ? (
                      <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0 ml-1 mr-1" />
                    )}
                    <span>Upper & lower case</span>
                  </div>

                  <div
                    className={`flex items-center gap-1.5 ${
                      hasNumber ? "text-indigo-700 font-medium" : "text-slate-500"
                    }`}
                  >
                    {hasNumber ? (
                      <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0 ml-1 mr-1" />
                    )}
                    <span>At least 1 number (0-9)</span>
                  </div>

                  <div
                    className={`flex items-center gap-1.5 ${
                      hasSpecial ? "text-indigo-700 font-medium" : "text-slate-500"
                    }`}
                  >
                    {hasSpecial ? (
                      <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0 ml-1 mr-1" />
                    )}
                    <span>Special character (!@#$)</span>
                  </div>
                </div>
              </div>
            )}

            {/* Volunteer Specific Fields */}
            {role === "volunteer" ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Your Skills & Competencies (comma separated)
                  </label>
                  <input
                    type="text"
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    placeholder="e.g. First Aid, Gardening, Tutoring, Coding"
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Short Bio & Volunteering Interests
                  </label>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Briefly tell NGOs about your passion for community service..."
                    className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
                  />
                </div>
              </>
            ) : (
              /* NGO Specific Fields */
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Areas of Social Work / Causes *
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {availableCauses.map((c) => {
                      const active = ngoCauses.includes(c);
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => handleCauseToggle(c)}
                          className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-all ${
                            active
                              ? "bg-primary text-white border-primary"
                              : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mission Statement *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={ngoMission}
                      onChange={(e) => setNgoMission(e.target.value)}
                      placeholder="e.g. Protecting coastal wildlife and empowering volunteers..."
                      className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Organization Vision
                    </label>
                    <textarea
                      rows={2}
                      value={ngoVision}
                      onChange={(e) => setNgoVision(e.target.value)}
                      placeholder="e.g. A sustainable, thriving community with zero waste..."
                      className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <span>Registering Account in Firebase...</span>
              ) : (
                <>
                  <span>
                    Create {role === "ngo" ? "NGO Organizer" : "Volunteer"} Account
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="text-center pt-2">
              <span className="text-xs text-slate-500">Already have an account? </span>
              <Link
                href="/auth/login"
                className="text-xs font-bold text-primary hover:underline"
              >
                Sign in here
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
