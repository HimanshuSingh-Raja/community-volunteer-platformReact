# COMPLETE PROJECT AUDIT REPORT
## ImpactBridge – Community Volunteer Platform
**Course:** LPU INT257 (Next.js) CA Project-Based Assessment  
**Auditor Roles:** Senior Next.js Developer, Software QA Tester, Firebase Security Auditor & Academic Evaluator  
**Audit Date:** March 2026  
**Project Directory:** `/Users/himanshu/Downloads/58. Community Volunteer Platform`

---

## 1. EXECUTIVE SUMMARY & AUDIT SCORECARD

A comprehensive audit was performed across the codebase of **ImpactBridge – Community Volunteer Platform**. The inspection evaluated Next.js App Router architecture, Firebase Authentication, Cloud Firestore integration, role-based authorization, UI/UX responsiveness, all 10 core functional areas, 6 end-to-end workflows, and the official LPU INT257 CA assessment rubric.

| Assessment Category | Total Checks | PASS | PARTIAL | FAIL | NOT VERIFIED | Category Health |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **1. Project Structure & Next.js Architecture** | 12 | 6 | 4 | 2 | 0 | ⚠️ Needs Remediation |
| **2. Required Core Functionality (10 Areas)** | 10 | 6 | 3 | 1 | 0 | ⚠️ Good, Feature Gaps |
| **3. Firebase Integration & Database** | 14 | 5 | 5 | 2 | 2 | ⚠️ Dual-Store Architecture |
| **4. Authorization & Security** | 10 | 2 | 3 | 5 | 0 | 🚨 Critical Vulnerabilities |
| **5. UI/UX & Design System** | 12 | 9 | 3 | 0 | 0 | ✅ Strong Visuals |
| **6. End-to-End Workflows** | 6 | 4 | 2 | 0 | 0 | ✅ Functional Workflows |
| **7. INT257 Academic Rubric (100 Marks)** | 5 | 1 | 2 | 2 | 0 | ⚠️ Academic Gaps |
| **8. Submission & Repository Compliance** | 8 | 1 | 1 | 6 | 0 | 🚨 Immediate Action Needed |
| **TOTAL** | **77** | **34** | **23** | **18** | **2** | **Overall Readiness: 58.4%** |

### Key Executive Findings
1. **Critical Security Flaw – Route Guards Bypassable:** There is no server-side middleware (`middleware.ts`). Dashboard layouts render child pages even when the authenticated user’s role does not match (e.g., a volunteer can load `/dashboard/admin`, see all NGOs and users, and execute actions).
2. **Auto-Login on First Visit:** Visitors opening the platform for the first time are automatically authenticated into `localStorage` as demo volunteer `Sarah Jenkins`, preventing any real unauthenticated landing page experience unless explicitly logged out.
3. **Dual-Store Architecture (LocalStorage Primary, Firestore Secondary):** UI components read exclusively from browser `localStorage` and `mockData.ts`. Firestore is updated asynchronously via fire-and-forget calls, but components do not subscribe to Firestore or query it on render. A manual "Sync from Cloud" button on the Admin page is required to pull remote Firestore documents.
4. **Firebase Storage is Dead Code:** `storage = getStorage(app)` is initialized in `src/lib/firebase.ts`, but no file, image, or certificate PDF upload logic exists anywhere in the codebase. All images are Unsplash URLs.
5. **Login Route Flaw:** The login page uses substring matching on the user’s email address (`email.includes("admin")` or `email.includes("ngo")`) rather than querying the user's assigned role from the database.
6. **Academic Submission Non-Compliance:** The project directory is **not a Git repository** (no `.git`), has no GitHub remote, no deployed live URL, no video presentation link, and does not document the two team members’ registration numbers or individual contributions.

---

## 2. PHASE 1: PROJECT STRUCTURE & NEXT.JS APP ROUTER AUDIT

### 2.1 App Router & Directory Structure
- **Routing:** Uses Next.js 14 App Router under `src/app`.
- **Dynamic Routes:**
  - `src/app/opportunities/[id]/page.tsx` (Opportunities dynamic view)
  - `src/app/ngos/[id]/page.tsx` (NGO dynamic view)
  - `src/app/verify-certificate/[id]/page.tsx` (Public certificate verification view)
- **Defect in Certificate Verification Route:** `src/app/verify-certificate/[id]` exists, but there is **no** `src/app/verify-certificate/page.tsx`. Navigating to `/verify-certificate` results in a Next.js 404 Not Found error. In `Navbar.tsx`, the link hardcodes `/verify-certificate/CERT-2026-GEF-1049`.

### 2.2 Client vs. Server Components
- **Architecture Imbalance:** 27 out of 28 page and layout files explicitly declare `"use client"`.
- **Only 1 Server Component exists:** `src/app/layout.tsx`.
- **Missing SSR/RSC Capabilities:** Public directory pages like `/opportunities`, `/ngos`, and landing `/page.tsx` fetch nothing on the server and use no static rendering benefits of Next.js 14. They rely purely on client-side React hooks (`useState`, `useEffect`).

### 2.3 Missing Next.js App Router Conventions
- **No `loading.tsx`:** Found **0** `loading.tsx` boundary files across all routes.
- **No `error.tsx`:** Found **0** `error.tsx` boundary files across all routes. Uncaught runtime exceptions crash the client bundle.
- **No `not-found.tsx`:** Found **0** custom 404 pages.
- **No API Routes:** `src/app/api/` does not exist. There are zero Next.js API Route Handlers (`route.ts`).
- **No Server Actions:** Zero `'use server'` directives exist.
- **No `middleware.ts`:** No request interception or cookie-based session verification is performed.

### 2.4 Redundant / Duplicate Files & Code Organization
- **Duplicate Firebase Export:** `lib/firebase.ts` (at project root) contains only `export * from "@/lib/firebase";`. It is never imported by any file and is an unnecessary duplicate of `src/lib/firebase.ts`.
- **ESLint & Compiler Warnings:** 
  - Over 15 compiler warnings for using native `<img>` elements instead of `next/image` (`<Image />`), leading to unoptimized LCP and cumulative layout shifts.
  - Over 10 React hook warnings (`react-hooks/exhaustive-deps`) due to missing `loadData` dependencies in `useEffect`.

---

## 3. PHASE 2: REQUIRED FUNCTIONALITY AUDIT (10 CORE AREAS)

| # | Functional Area | Status | Verification & Evidence | Deficiencies & Gaps |
|:---:|---|:---:|---|---|
| **1** | **Volunteer Registration & Profiles** | **PARTIAL** | `src/app/auth/signup/page.tsx`, `src/app/dashboard/volunteer/profile/page.tsx` | Profile editing works for text fields (name, phone, location, bio, skills). Profile picture cannot be uploaded (hardcoded Unsplash URLs). User cannot change email. |
| **2** | **Campaign Creation & Management** | **PARTIAL** | `src/app/dashboard/ngo/events/new/page.tsx`, `src/app/dashboard/ngo/events/page.tsx` | NGO can create events with schedule, seats, skills, perks. NGO can delete events. **Update/Edit Campaign is completely missing**; once posted, details cannot be modified. |
| **3** | **Campaign Search & Filtering** | **PASS** | `src/app/opportunities/page.tsx` | Search by keywords, title, city, NGO name; filter by 6 categories; filter by format (on-site, remote, hybrid); toggle available seats. Fully reactive. |
| **4** | **Dynamic Campaign Details Pages** | **PASS** | `src/app/opportunities/[id]/page.tsx` | Renders NGO details, capacity progress bar, schedule, required skills, perks, prerequisites, map/location details, and direct Apply button. |
| **5** | **Volunteer Registration Workflow** | **PASS** | `src/components/common/ApplyModal.tsx`, `src/app/dashboard/ngo/applications/page.tsx` | Captures motivation statement, skills, and phone. Automatically prevents duplicate applications (`store.applyForEvent`). NGO review queue allows approving/rejecting with remarks. |
| **6** | **Volunteer Participation Tracking** | **PASS** | `src/app/dashboard/ngo/attendance/page.tsx`, `src/app/dashboard/volunteer/history/page.tsx` | NGO can record attendance, input verified hours, and add notes. Verified hours automatically append to the volunteer's hours ledger and increase cumulative profile hours. |
| **7** | **Skill-Based Volunteer Matching** | **FAIL** | `src/app/opportunities/page.tsx`, `src/app/dashboard/volunteer/page.tsx` | The syllabus explicitly mandates skill-based volunteer matching. In the codebase, this is only a manual text query matching skills in a search bar. There is **no automated recommendation engine** matching `user.skills` against `event.skillsRequired`. |
| **8** | **Organizer (NGO) Dashboard** | **PASS** | `src/app/dashboard/ngo/page.tsx` | Displays organization verification status, event capacity bar chart, pending application queue with 1-click approvals, KPI counters, and navigation sub-links. |
| **9** | **Volunteer Dashboard** | **PARTIAL** | `src/app/dashboard/volunteer/page.tsx` | Displays verified hours counter, application status, certificates list. However, **monthly hours chart data is hardcoded** (`monthlyData = [{month: "Nov", hours: 5}, ...]`), not derived from the real attendance ledger. |
| **10** | **Administrative Monitoring** | **PASS** | `src/app/dashboard/admin/page.tsx` & sub-pages | Real-time platform KPI metrics, pending NGO verification approvals/rejections, user account governance (active/suspended toggle), activity audit, and database sync utilities. |

---

## 4. PHASE 3: FIREBASE AUDIT

### 4.1 SDK & Configuration
- **SDK Version:** `firebase: ^10.14.1` installed in `package.json`.
- **Environment Variables:** Defined in `.env.local` with standard `NEXT_PUBLIC_FIREBASE_*` configuration. Configuration presence check is handled safely via `isRealFirebaseConfigured`.
- **Credential Safety:** No keys are exposed in client errors or public logs.

### 4.2 Firebase Authentication Implementation
- **Email/Password:** Implemented in `src/context/AuthContext.tsx` via `createUserWithEmailAndPassword` and `signInWithEmailAndPassword`.
- **Google Sign-In:** Implemented via `GoogleAuthProvider` and `signInWithPopup`. Fallback demo data is provided if offline or unauthorized domain.
- **Google Provider Assumption:** The code correctly includes error handling for `auth/configuration-not-found`, `auth/popup-closed-by-user`, and `auth/unauthorized-domain`.
- **Session Persistence:** Configured with `browserLocalPersistence`.
- **Password Reset:** Implemented via `sendPasswordResetEmail`.
- **Authentication Flaw (Login Routing):**
  In `src/app/auth/login/page.tsx` (lines 61-70):
  ```typescript
  if (email.toLowerCase().includes("admin")) {
    router.push("/dashboard/admin");
  } else if (email.toLowerCase().includes("greenearth") || email.toLowerCase().includes("ngo")) {
    router.push("/dashboard/ngo");
  } else {
    router.push("/dashboard/volunteer");
  }
  ```
  Redirection is evaluated by checking if the user's email string literally contains `"admin"` or `"ngo"`, rather than reading `user.role` from Firestore/store. An NGO registering with `info@redcross.org` is mistakenly routed to `/dashboard/volunteer`.

### 4.3 Firestore Integration & Dual-Store Reality
- **Firestore Service Layer:** `src/lib/firestoreService.ts` contains set/get methods for 8 collections: `users`, `ngos`, `campaigns`, `applications`, `attendance`, `volunteerHours`, `certificates`, `notifications`.
- **Dual-Store Bottleneck:** The application does **not** use Firestore as its primary live data layer:
  - On page load, all pages read synchronously from `localStorage` (via `store.ts`).
  - Writes are dispatched to `localStorage` immediately, then fire-and-forget dispatched to Firestore (`firestore*.set().catch(...)`).
  - Firestore data is never fetched on component mount. There are **zero `onSnapshot` real-time listeners**.
  - Cross-device data synchronization is broken: A volunteer applying on Device A will not appear in the NGO's dashboard on Device B unless Device B's administrator manually opens the Admin Overview and clicks "Sync Cloud Database".
- **Initial Visitor State:** If a new user opens an incognito window, `localStorage` has no data. Instead of querying Firestore, `store.ts` falls back to `mockData.ts` and auto-authenticates the user as `Sarah Jenkins`.

### 4.4 Firebase Storage Integration
- **Status: FAIL (Not Implemented).**
- `storage = getStorage(app)` is declared, but never called.
- No files are uploaded to Firebase Storage. All avatars, banners, and NGO logos are external Unsplash URLs.
- Certificate PDFs are generated client-side via jsPDF in memory and directly downloaded to the user's disk; they are never stored in Firebase Storage buckets.

---

## 5. PHASE 4: AUTHORIZATION & SECURITY AUDIT

### 5.1 Route Guard Vulnerabilities (Critical Severity)
There is **no server-side middleware** (`middleware.ts`). All route guards are purely client-side within `layout.tsx` files.
In `src/app/dashboard/admin/layout.tsx`:
```tsx
{role !== "admin" && (
  <div className="mb-6 p-4 bg-purple-50 border border-purple-200 rounded-xl flex items-center justify-between text-xs text-purple-900">
    <div className="flex items-center gap-2">
      <ShieldCheck className="w-4 h-4 text-purple-600" />
      <span>You are viewing in <strong>{role}</strong> mode.</span>
    </div>
    <button onClick={() => quickSwitchRole("admin")}>
      Switch to Super Admin Alexander Vance
    </button>
  </div>
)}
{children}
```
**Impact:** If a volunteer navigates directly to `/dashboard/admin` or `/dashboard/admin/users`, the layout shows an informational banner and **still renders `{children}`**. The volunteer has full access to suspend users, approve/reject NGOs, and view all platform activities.

### 5.2 Universal Role Elevation via `RoleSwitcher`
- The `RoleSwitcher` component is embedded directly in the public `Navbar.tsx`.
- Any authenticated user can click the dropdown and immediately elevate their session to `Super Admin` or `NGO Manager` without re-authenticating or supplying credentials.
- While intended for demonstration convenience, leaving this in production violates basic access control principles.

### 5.3 Missing Firestore & Storage Security Rules
- There is **no `firestore.rules` file** in the project repository.
- There is **no `storage.rules` file** in the project repository.
- If the connected Firebase project uses default test mode (`allow read, write: if true;`), any client can overwrite or wipe entire collections using standard Firebase SDK calls. If it uses production lock mode, all fire-and-forget write operations in `firestoreService.ts` silently fail.

### 5.4 Data Isolation Across Organizations
- In `store.getNgoApplications(ngoId)` and `store.getNgoEvents(ngoId)`, isolation is filtered purely on the client side.
- A malicious client can execute `store.getApplications()` in the browser developer console and inspect private phone numbers, emails, and motivation statements of volunteers across all other NGOs.

---

## 6. PHASE 5: UI/UX & RESPONSIVE DESIGN AUDIT

| Screen / Component | Desktop | Tablet | Mobile | Visual Consistency | Empty States | Loading States |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **Landing Page (`/`)** | ✅ | ✅ | ✅ | Clean palette, high contrast | N/A | Adequate |
| **Login & Signup (`/auth/*`)** | ✅ | ✅ | ✅ | Consistent cards & forms | N/A | Button spinners |
| **Google Role Modal** | ✅ | ✅ | ✅ | Branded Google G-logo | N/A | Spinner present |
| **Opportunities Directory** | ✅ | ✅ | ✅ | Responsive search grid | Present | Missing skeleton |
| **Opportunity Details (`/opportunities/[id]`)** | ✅ | ✅ | ✅ | High-fidelity card layout | Back link | Missing skeleton |
| **NGO Public Directory (`/ngos`)** | ✅ | ✅ | ✅ | Clean 3-column grid | Present | Missing skeleton |
| **Volunteer Dashboard (`/dashboard/volunteer`)** | ✅ | ✅ | ✅ | Recharts & KPI grid | Present | Static render |
| **Volunteer History & Hours** | ✅ | ✅ | ✅ | Full tabular layout | Present | Static render |
| **NGO Dashboard & Applications** | ✅ | ✅ | ✅ | Interactive review queue | Present | Static render |
| **Attendance Verification** | ✅ | ✅ | ✅ | Input fields in table | Present | Static render |
| **Admin Dashboard Overview** | ✅ | ✅ | ✅ | Dual charts & KPI cards | Present | Seed/Sync spinners |
| **Certificate Verification (`/verify-certificate/[id]`)** | ✅ | ✅ | ✅ | Official credential badge | Present | 404 on base path |

---

## 7. PHASE 6: WORKFLOW TESTING (6 END-TO-END WORKFLOWS)

### Workflow 1: Volunteer Registration → Profile → Browse → Apply → Application Status
- **Execution:** User creates volunteer account → profile is initialized in `store` and Firestore → user opens `/opportunities` → clicks Apply → `ApplyModal` opens → motivation statement entered → `store.applyForEvent` executes → application appears in `/dashboard/volunteer`.
- **Result:** **PASS (Client Store) / PARTIAL (Auth Routing).** Works end-to-end. Caveat: If the volunteer signs up with an email containing "ngo", login redirects them to the NGO dashboard.

### Workflow 2: NGO Signup → Profile → Event Creation → Manage Applications → Approve Volunteers
- **Execution:** User signs up as NGO → NGO profile initialized with `"pending"` verification → event published at `/dashboard/ngo/events/new` → applicant submits application → NGO opens `/dashboard/ngo/applications` → clicks "Approve" with remarks → attendance slot automatically initialized.
- **Result:** **PASS.** All steps trigger appropriate state changes and cross-notification updates.

### Workflow 3: Volunteer Participation → Attendance Verification → Hours Verification → Certificate Generation
- **Execution:** NGO navigates to `/dashboard/ngo/attendance` → inputs verified hours → clicks "Verify" → `store.verifyAttendance` runs → `volunteerHours` ledger is credited → volunteer profile cumulative hours increase → NGO navigates to `/dashboard/ngo/certificates` → selects eligible volunteer → clicks "Issue Certificate" → jsPDF generates official landscape vector certificate → verification code recorded.
- **Result:** **PASS.** Tamper-proof certificate generated with verified seal, signatory, and verification code.

### Workflow 4: Admin Login → Manage NGOs → Verify NGOs → Monitor Users & Events
- **Execution:** Admin signs in → pending NGOs displayed on overview and `/dashboard/admin/ngos` → Admin clicks "Approve" → NGO verification status updates to `"verified"` → NGO's events become visible in public directories → Admin can suspend user accounts or audit events.
- **Result:** **PASS.** Fully functional in client store.

### Workflow 5: Google Signup → Role Selection for New Users → Firestore Profile Creation → Dashboard Redirection
- **Execution:** User clicks "Continue with Google" → `GoogleAuthProvider` popup triggers → if new UID, `GoogleRoleModal` opens → user selects Volunteer or NGO and provides phone/skills → `completeGoogleRegistration` saves profile document.
- **Result:** **PASS (Logic Verified) / NOT VERIFIED (Live Google Console).** The fallback mode and modal flow are verified. Live testing against Google's OAuth servers requires adding `localhost:3000` to Google Cloud Console Authorized Domains and enabling Google Provider in Firebase Console.

### Workflow 6: Existing Google User Login → Existing Role Retrieval → Correct Dashboard Redirection
- **Execution:** Existing Google user authenticates → system queries matching UID/email in `store` → modal is bypassed → session restores existing role → user redirected to corresponding dashboard.
- **Result:** **PASS.** Existing profile integrity is maintained without role overwrites.

---

## 8. PHASE 7: INT257 ACADEMIC REQUIREMENTS & RUBRIC EVALUATION

| Rubric Component | Allocated Marks | Estimated Current Score | Status | Academic Evaluation & Deficiency |
|---|:---:|:---:|:---:|---|
| **1. Functionality** | **20 Marks** | **14 / 20** | **PARTIAL** | Core volunteer and NGO workflows operate cleanly. Deductions for: missing Campaign Edit/Update, missing automated skill-matching engine, client-only dual store, and hardcoded chart data on the volunteer dashboard. |
| **2. User Interface** | **10 Marks** | **8.5 / 10** | **PASS** | Exceptional visual aesthetic, responsive layouts, cohesive brand color palette, clean typography, and interactive Recharts visualizations. Minor deduction for using native `<img>` instead of `<Image />` and missing skeleton loaders. |
| **3. Documentation** | **10 Marks** | **3 / 10** | **FAIL** | Existing `README.md` is a technical summary, but lacks mandatory INT257 academic sections: Course Code, Problem Statement, Objectives, Team Registration Numbers, Next.js Concepts breakdown, Application Screenshots, and Member Contributions. |
| **4. Video Presentation** | **10 Marks** | **0 / 10** | **FAIL** | No video presentation link (YouTube/Drive) is provided or referenced in the repository. |
| **5. Viva & Class Presentation** | **50 Marks** | **32 / 50** | **PARTIAL** | Evaluators will scrutinize Next.js architecture and security. If asked why all pages are `"use client"`, why there is no `middleware.ts`, or why route guards permit role bypass, significant marks will be lost. |
| **TOTAL** | **100 Marks** | **57.5 / 100** | **Grade: Pass / Needs Improvement** | **Current estimated grade is in the 55–60% band. Remediation of security, documentation, and Next.js features will elevate this to 90%+.** |

---

## 9. PHASE 8: SUBMISSION REQUIREMENTS COMPLIANCE

| Requirement Item | Status | Current Codebase State | Mandatory Fix for Submission |
|---|:---:|---|---|
| **Project Title** | **PASS** | "ImpactBridge – Community Volunteer Platform" | Documented in `README.md` and `layout.tsx`. |
| **Team Name** | **FAIL** | Not specified anywhere | Must be assigned and added to documentation. |
| **Course Code INT257** | **FAIL** | Not found in `README.md` or metadata | Must be explicitly placed in header of project documentation. |
| **Registration Numbers** | **FAIL** | Not documented | Must document Registration Numbers for both team members. |
| **GitHub Repository Link** | **FAIL** | **Directory is not a Git repository** | Run `git init`, commit project, create remote repo, and document URL. |
| **Deployed Project Link** | **FAIL** | No live URL (Vercel/Netlify) | Deploy project to Vercel and record public production URL. |
| **Video Presentation Link** | **FAIL** | No link present | Record 5-7 min demonstration video and provide public link. |
| **Individual Member Contributions** | **FAIL** | Not documented (Team size: 2 members) | Add comprehensive contribution table splitting responsibilities for Member 1 and Member 2. |

---

## 10. PHASE 9: MASTER AUDIT MATRIX

| Requirement / Component | Status | Evidence / File | Problem Identified | Recommended Technical Fix |
|---|:---:|---|---|---|
| **App Directory Routing** | **PASS** | `src/app/*` | Proper nested folder routing structure across pages. | Maintain current structure. |
| **Public Certificate Route** | **FAIL** | `src/app/verify-certificate/[id]/page.tsx` | Navigating to `/verify-certificate` gives a 404; navbar hardcodes a static ID. | Create `src/app/verify-certificate/page.tsx` with a standalone search input; fix navbar link. |
| **Route Protection & Security** | **FAIL** | `src/app/dashboard/*/layout.tsx` | Layouts display a banner but render `{children}` when roles do not match; any user can view admin tools. | Implement `src/middleware.ts` and redirect unauthorized roles to login or their assigned dashboard. |
| **Universal Role Switcher** | **FAIL** | `src/components/common/RoleSwitcher.tsx` | Embedded in public Navbar; allows unauthenticated privilege escalation to Super Admin. | Remove or gate behind an environment flag (`NODE_ENV === 'development'`) or admin session check. |
| **Auto-Authentication on Load** | **FAIL** | `src/context/AuthContext.tsx` (L93-101) | New visitors are auto-logged in as `Sarah Jenkins` on first visit. | Remove auto-login block; unauthenticated visitors should see public landing page and Login/Register CTA. |
| **Login Email String Matching** | **FAIL** | `src/app/auth/login/page.tsx` (L61-70) | Dashboard redirect relies on `email.includes("admin")` or `email.includes("ngo")`. | Read role directly from `res.user.role` or `user.role` after authentication. |
| **Firebase Storage Integration** | **FAIL** | `src/lib/firebase.ts` (L55) | `storage` initialized but never used. No file/image upload logic exists. | Implement image upload using `uploadBytes` and `getDownloadURL` for avatars and NGO logos. |
| **Firestore Security Rules** | **FAIL** | Root directory | No `firestore.rules` file exists in the repository. | Add `firestore.rules` with strict role-based read/write checks and submit with project. |
| **Firestore Real-time Sync** | **PARTIAL** | `src/lib/store.ts` | LocalStorage is primary store; Firestore is fire-and-forget; no real-time cross-device updates. | Add real-time `onSnapshot` listeners or fetch directly from Firestore service on page load. |
| **Skill-Based Matching** | **FAIL** | `src/app/opportunities/page.tsx` | Only raw keyword text matching exists; no automated skill recommendation algorithm. | Implement a "Recommended For You" section comparing `user.skills` with `event.skillsRequired`. |
| **Campaign Edit / Update** | **FAIL** | `src/app/dashboard/ngo/events/page.tsx` | NGO can create and delete campaigns, but cannot edit existing details. | Create `/dashboard/ngo/events/[id]/edit/page.tsx` or an Edit Modal for event updates. |
| **Volunteer Dashboard Chart** | **PARTIAL** | `src/app/dashboard/volunteer/page.tsx` (L59) | Monthly hours chart uses a hardcoded static array instead of verified hours ledger. | Dynamically compute monthly totals from `hoursList` grouped by month string. |
| **Next.js Conventions (loading/error)** | **FAIL** | `src/app/*` | Zero `loading.tsx` and zero `error.tsx` boundary files exist in the project. | Add `loading.tsx` skeletons and `error.tsx` boundaries to root and dashboard routes. |
| **Next.js Image Optimization** | **PARTIAL** | Multiple components | 15+ ESLint warnings for using native `<img>` instead of `<Image />` from `next/image`. | Replace `<img>` with Next.js `<Image />` or configure `remotePatterns` in `next.config.mjs`. |
| **Git & Version Control** | **FAIL** | Project Root | Directory is not initialized as a git repository (`.git` does not exist). | Initialize git repository, commit files, and link to GitHub remote. |
| **Academic Documentation** | **FAIL** | `README.md` | Missing INT257 syllabus sections, team registration numbers, and member contribution split. | Rewrite documentation to satisfy INT257 rubric requirements. |

---

## 11. PHASE 10: PRIORITY FIX PLAN & TECHNICAL REMEDIATION ROADMAP

### CLASSIFICATION 1: CRITICAL ISSUES (Security, Authentication & Data Integrity)

#### Issue 1.1: Route Guard Role Escalation Bypass
- **Exact File Path:** `src/app/dashboard/admin/layout.tsx`, `src/app/dashboard/ngo/layout.tsx`, `src/app/dashboard/volunteer/layout.tsx`
- **Problem Description:** Layouts check `role !== "admin"` or `role !== "ngo"`, display a friendly banner with a switch button, and render `{children}` anyway.
- **Why It Matters:** Any user or visitor can access the admin dashboard, inspect all users and NGOs, approve/reject organizations, and suspend accounts.
- **Recommended Solution:** Replace the banner with an immediate client-side redirect (`router.replace("/dashboard/volunteer")`) or render an Access Denied screen without `{children}`. Implement Next.js `middleware.ts` for server-side path protection.
- **Testing Procedure:** Log in as volunteer Sarah Jenkins. Attempt to navigate to `/dashboard/admin`. Verify that access is blocked and the user is redirected.

#### Issue 1.2: Auto-Login of Unauthenticated Visitors
- **Exact File Path:** `src/context/AuthContext.tsx` (lines 93–101)
- **Problem Description:** `syncUserState()` automatically sets `user` to `volunteer@community.org` if no localStorage UID is present.
- **Why It Matters:** It is impossible to view the site as an unauthenticated guest. Evaluators opening the site see an already logged-in session, distorting the authentication workflow.
- **Recommended Solution:** Remove the default volunteer fallback block. When no session UID exists in `localStorage`, set `user = null` and `loading = false`.
- **Testing Procedure:** Open an incognito browser window at `http://localhost:3000`. Verify that the navbar displays "Sign In" and "Get Started", not Sarah Jenkins' profile.

#### Issue 1.3: Hardcoded Email Substring Matching on Login
- **Exact File Path:** `src/app/auth/login/page.tsx` (lines 61–70)
- **Problem Description:** Redirects users based on whether their email contains `"admin"` or `"ngo"`.
- **Why It Matters:** Legitimate NGOs registering with emails such as `director@savethechildren.org` get redirected to the volunteer dashboard.
- **Recommended Solution:** Read the user's role from the authenticated user object (`user.role`) and redirect accordingly:
  ```typescript
  if (authenticatedUser.role === "admin") router.push("/dashboard/admin");
  else if (authenticatedUser.role === "ngo") router.push("/dashboard/ngo");
  else router.push("/dashboard/volunteer");
  ```
- **Testing Procedure:** Register a new NGO with email `contact@cleanwater.org`. Sign in and verify redirection to `/dashboard/ngo`.

#### Issue 1.4: Missing Firestore Security Rules
- **Exact File Path:** `firestore.rules` (to be created at project root)
- **Problem Description:** No rules file is included in the project repository.
- **Why It Matters:** The project is vulnerable to database injection/wiping if test rules are active, or silent write failures if production rules are locked.
- **Recommended Solution:** Create `firestore.rules` enforcing that only authenticated users can write to their own profile, only NGOs can update attendance/certificates, and only admins can modify NGO verification status.
- **Testing Procedure:** Deploy rules via Firebase CLI or Firebase Console and run test queries.

---

### CLASSIFICATION 2: HIGH PRIORITY (Missing Mandatory Features & Broken Routes)

#### Issue 2.1: Missing Certificate Verification Landing Page (404 Error)
- **Exact File Path:** `src/app/verify-certificate/page.tsx` (currently missing)
- **Problem Description:** Navigating to `/verify-certificate` throws a 404 because only `[id]/page.tsx` exists. The Navbar links to a hardcoded certificate ID.
- **Why It Matters:** Evaluators clicking "Verify Certificate" expect a search portal where they can enter any Certificate ID.
- **Recommended Solution:** Create `src/app/verify-certificate/page.tsx` featuring a clean certificate ID search input and QR scanner placeholder that redirects to `/verify-certificate/[id]`. Update the Navbar link from `/verify-certificate/CERT-2026-GEF-1049` to `/verify-certificate`.
- **Testing Procedure:** Click "Verify Certificate" in the Navbar. Verify that the landing page renders without error, enter `CERT-2026-GEF-1049`, and verify certificate details load.

#### Issue 2.2: Missing Campaign Update / Edit Capability
- **Exact File Path:** `src/app/dashboard/ngo/events/page.tsx` & `src/lib/store.ts`
- **Problem Description:** The INT257 problem statement mandates Campaign CRUD. The application supports Create, Read, and Delete, but Update is missing.
- **Why It Matters:** An NGO cannot edit campaign dates, seat capacity, or descriptions after creation.
- **Recommended Solution:** Add an "Edit" action button in `NgoEventsPage` opening an Edit Modal or navigating to `/dashboard/ngo/events/[id]/edit`, connected to `store.saveEvent` with the existing event ID.
- **Testing Procedure:** Click "Edit" on an existing campaign, modify seat capacity from 20 to 25, save, and verify that the updated capacity appears in the event table and public opportunity page.

#### Issue 2.3: Missing Automated Skill-Based Matching
- **Exact File Path:** `src/app/dashboard/volunteer/page.tsx` & `src/app/opportunities/page.tsx`
- **Problem Description:** Skill matching is only available as a manual keyword search. There is no automated recommendation based on volunteer profile skills.
- **Why It Matters:** "Skill-based volunteer matching" is an explicit functional requirement in the INT257 problem statement.
- **Recommended Solution:** Add a "Recommended Opportunities For You" component on the Volunteer Dashboard that filters events where `event.skillsRequired` overlaps with `user.skills`.
- **Testing Procedure:** Set volunteer skills to "First Aid". Verify that opportunities requiring "First Aid" are surfaced under a "Recommended For Your Skills" banner.

#### Issue 2.4: Hardcoded Monthly Hours Chart Data
- **Exact File Path:** `src/app/dashboard/volunteer/page.tsx` (lines 59–64)
- **Problem Description:** The monthly trend chart displays a static mock array (`[{ month: "Nov", hours: 5 }, ...]`) rather than computing hours from the user's verified hours ledger.
- **Why It Matters:** When an NGO verifies hours for a volunteer, the volunteer's hours counter increases, but the chart never reflects the change.
- **Recommended Solution:** Compute `monthlyData` dynamically by aggregating `hoursList` entries by their `date` month string.
- **Testing Procedure:** Verify 10 hours for a volunteer in March. Verify that the March bar on the volunteer's dashboard increases by 10.

---

### CLASSIFICATION 3: MEDIUM PRIORITY (Academic Compliance & Next.js Conventions)

#### Issue 3.1: Missing Next.js Loading and Error Boundaries
- **Exact File Path:** `src/app/loading.tsx`, `src/app/error.tsx`, `src/app/not-found.tsx`
- **Problem Description:** Zero loading or error boundaries are implemented.
- **Why It Matters:** Next.js App Router evaluation criteria specifically assess proper use of streaming, loading states, and error handling.
- **Recommended Solution:** Add global `loading.tsx` (animated pulse skeleton), `error.tsx` (graceful recovery with "Try Again" button), and `not-found.tsx` (custom 404 page).
- **Testing Procedure:** Navigate to an invalid URL (`/invalid-path`) and verify the custom 404 page appears.

#### Issue 3.2: Missing Project Version Control (No Git Repository)
- **Exact File Path:** Root directory
- **Problem Description:** The directory contains no `.git` folder. No commit history or GitHub remote exists.
- **Why It Matters:** GitHub repository submission is a mandatory academic requirement carrying dedicated marks.
- **Recommended Solution:** Run `git init`, create `.gitignore` (ignoring `.next`, `node_modules`, `.env.local`), make an initial commit, push to GitHub, and document the link.
- **Testing Procedure:** Run `git status` and `git remote -v` to confirm a clean tracking branch connected to GitHub.

#### Issue 3.3: Missing Academic Submission Details in Documentation
- **Exact File Path:** `README.md`
- **Problem Description:** Lacks Course Code INT257, Team Name, Registration Numbers, individual member contributions, and application screenshots.
- **Why It Matters:** Documentation carries 10 dedicated marks in the rubric.
- **Recommended Solution:** Structure `README.md` to include all 12 mandatory sections defined in Phase 8 of the audit instructions.

---

### CLASSIFICATION 4: LOW PRIORITY (Code Cleanup & Minor Visual Polish)

#### Issue 4.1: Native `<img>` Tags Causing Compiler Warnings
- **Exact File Path:** 15 files across `src/components/` and `src/app/`
- **Problem Description:** Using standard HTML `<img>` elements instead of `next/image` (`<Image />`).
- **Recommended Solution:** Replace `<img>` with `<Image />` and configure `next.config.mjs` images domains for `images.unsplash.com`.

#### Issue 4.2: Redundant Duplicate File `lib/firebase.ts`
- **Exact File Path:** `/Users/himanshu/Downloads/58. Community Volunteer Platform/lib/firebase.ts`
- **Problem Description:** Unnecessary 2-line root file re-exporting `@/lib/firebase`.
- **Recommended Solution:** Delete the redundant file to maintain a clean codebase structure.

---

## 12. TOP 10 HIGH-PRIORITY ISSUES LIST

1. **Dashboard Route Protection:** Eliminate role bypass in dashboard layouts; block non-admins from `/dashboard/admin`.
2. **Auto-Login Removal:** Stop auto-authenticating visitors as Sarah Jenkins on first visit.
3. **Login Redirection Logic:** Fix email string matching; route users by database role.
4. **Certificate Verification Route:** Create `src/app/verify-certificate/page.tsx` to fix 404 error and update Navbar link.
5. **Campaign Edit Capability:** Implement campaign update functionality for NGOs.
6. **Skill-Based Matching Algorithm:** Add dynamic skill recommendation section on Volunteer Dashboard.
7. **Dynamic Hours Chart:** Replace hardcoded `monthlyData` with real aggregated verified hours.
8. **Firestore Security Rules:** Create and include `firestore.rules` in repository root.
9. **Next.js Loading & Error Boundaries:** Add `loading.tsx`, `error.tsx`, and `not-found.tsx`.
10. **Git Repository & Academic Documentation:** Initialize Git, push to GitHub, and update `README.md` with INT257 team details and contribution breakdown.

---

## 13. PRIORITIZED IMPLEMENTATION ROADMAP

```mermaid
flowchart LR
    Stage1["Stage 1: Security & Auth Fixes\n(Issues 1.1 - 1.4)"] --> Stage2["Stage 2: Core Feature Gaps\n(Issues 2.1 - 2.4)"]
    Stage2 --> Stage3["Stage 3: Next.js Optimization\n(Issues 3.1, 4.1)"]
    Stage3 --> Stage4["Stage 4: Submission & Academic Docs\n(Issues 3.2, 3.3)"]
```

### Stage 1: Security, Access Control & Route Guard Hardening
- Remove automatic login from `src/context/AuthContext.tsx`.
- Secure all dashboard layouts (`/admin`, `/ngo`, `/volunteer`) so unauthorized roles are redirected immediately.
- Fix login redirection to read `user.role` instead of email substring patterns.
- Create `firestore.rules` with strict role-based access rules.

### Stage 2: Feature Completeness & Workflow Gaps
- Create `src/app/verify-certificate/page.tsx` and point the Navbar link to it.
- Build Campaign Edit Modal/Page in `src/app/dashboard/ngo/events/`.
- Implement dynamic skill-based matching algorithm between `user.skills` and `event.skillsRequired`.
- Compute volunteer dashboard monthly chart data from the verified hours ledger.

### Stage 3: Next.js Conventions & Code Cleanup
- Create `loading.tsx`, `error.tsx`, and `not-found.tsx`.
- Replace native `<img>` elements with Next.js `<Image />` where appropriate.
- Remove redundant root `lib/firebase.ts`.

### Stage 4: Git Version Control & Academic Documentation
- Initialize git repository and commit clean codebase.
- Rewrite `README.md` to incorporate all INT257 requirements: Team Name, Registration Numbers, Problem Statement, Objectives, Next.js Concepts, Contribution Split, and Deployment Guide.
