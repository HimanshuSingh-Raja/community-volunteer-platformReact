"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, Mail, CheckCircle2, ShieldCheck, Award, ArrowRight } from "lucide-react";

export default function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail("");
    }
  };

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 mb-12">
          {/* Brand Col */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-white shadow-md">
                <Heart className="w-5 h-5 fill-white" />
              </div>
              <span className="text-xl font-bold text-white tracking-tight">
                Impact<span className="text-emerald-400">Bridge</span>
              </span>
            </Link>
            <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
              Empowering communities by connecting dedicated volunteers with verified non-profit organizations.
              Transparent hours tracking, verified attendance, and official blockchain-ready credentials.
            </p>
            <div className="flex items-center gap-3 text-xs text-slate-400 pt-2">
              <span className="flex items-center gap-1 text-emerald-400">
                <ShieldCheck className="w-4 h-4" /> Verified Non-Profits
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 text-accent">
                <Award className="w-4 h-4" /> Official Certificates
              </span>
            </div>
          </div>

          {/* Volunteers Col */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">For Volunteers</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/opportunities" className="hover:text-emerald-400 transition-colors">
                  Browse Opportunities
                </Link>
              </li>
              <li>
                <Link href="/dashboard/volunteer" className="hover:text-emerald-400 transition-colors">
                  Volunteer Dashboard
                </Link>
              </li>
              <li>
                <Link href="/dashboard/volunteer/history" className="hover:text-emerald-400 transition-colors">
                  Hours Tracker
                </Link>
              </li>
              <li>
                <Link href="/dashboard/volunteer/certificates" className="hover:text-emerald-400 transition-colors">
                  My Certificates
                </Link>
              </li>
            </ul>
          </div>

          {/* NGOs Col */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">For Organizations</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/auth/signup" className="hover:text-emerald-400 transition-colors">
                  Register Your NGO
                </Link>
              </li>
              <li>
                <Link href="/dashboard/ngo" className="hover:text-emerald-400 transition-colors">
                  NGO Portal
                </Link>
              </li>
              <li>
                <Link href="/dashboard/ngo/events/new" className="hover:text-emerald-400 transition-colors">
                  Post an Opportunity
                </Link>
              </li>
              <li>
                <Link href="/dashboard/ngo/certificates" className="hover:text-emerald-400 transition-colors">
                  Issue Certificates
                </Link>
              </li>
            </ul>
          </div>

          {/* Newsletter Col */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Stay Updated</h4>
            <p className="text-xs text-slate-400">
              Get notified of weekend volunteer drives and high-impact initiatives near you.
            </p>
            {subscribed ? (
              <div className="p-3 bg-emerald-900/40 border border-emerald-700/60 rounded-lg text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Thank you! You are subscribed to community updates.
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="space-y-2">
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-primary hover:bg-emerald-700 text-white text-xs font-semibold py-2 px-3 rounded-lg flex items-center justify-center gap-1 transition-colors"
                >
                  Subscribe <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} ImpactBridge Community Platform. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/#how-it-works" className="hover:text-slate-400">
              How It Works
            </Link>
            <Link href="/verify-certificate/CERT-2026-GEF-1049" className="hover:text-slate-400">
              Certificate Verification
            </Link>
            <Link href="/privacy" className="hover:text-slate-400">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-slate-400">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
