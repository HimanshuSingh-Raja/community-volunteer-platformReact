# ImpactBridge - Community Volunteer Platform

> A modern, professional, fully responsive Community Volunteer Platform built with **Next.js 14 (App Router), React.js, TypeScript, and Tailwind CSS**, featuring Firebase Authentication & Firestore integration, Recharts analytics, and high-fidelity PDF certificate generation with instant cryptographic verification.

---

## 🌟 Platform Highlights & Overview

ImpactBridge centralizes and streamlines the volunteering lifecycle between passionate volunteers and vetted non-profit organizations:
1. **Volunteers** discover initiatives, submit structured applications, log and track verified service hours, and download tamper-proof official PDF certificates.
2. **NGOs** publish volunteering opportunities, review applications, conduct on-site/remote attendance verification, finalize service hours, and issue accredited certificates.
3. **Platform Administrators** approve or reject NGO registrations, audit system-wide activities, manage user permissions, and supervise platform analytics.

---

## 🎨 UI/UX Design System
- **Primary Color:** Deep Forest Green (`#0F5132` / `#065F46`)
- **Accent Color:** Soft Vibrant Orange (`#F97316` / `#EA580C`)
- **Secondary & Surface:** Clean White cards with subtle border shadows (`#F8FAFC` canvas)
- **Typography:** Modern clean sans-serif typography with high contrast accessibility
- **Interactive Role Switcher:** 1-Click floating switcher allows evaluators to toggle between Volunteer (`Sarah Jenkins`), NGO Manager (`Green Earth Foundation`), and Super Admin (`Alexander Vance`) without losing session state or database records.

---

## 🏗️ Architecture & Technology Stack

| Layer | Technology | Details |
|---|---|---|
| **Framework** | Next.js 14 (App Router) | Static page generation & dynamic server rendering |
| **Language** | TypeScript (Strict Mode) | Full type-safety across models, stores, and components |
| **Styling** | Tailwind CSS | Modern bespoke color palette, responsive design |
| **Authentication** | Firebase Auth + Local Auth Context | Email/password login, role persistence, session manager |
| **Database** | Cloud Firestore + Store Engine | Collections for `users`, `ngos`, `events`, `applications`, `attendance`, `volunteerHours`, `certificates`, `notifications` |
| **Charts & Analytics**| Recharts | Responsive bar charts, monthly trends, and cause breakdown pie charts |
| **Certificate Engine** | jsPDF Vector Renderer | High-resolution landscape vector certificate with verified seals, signatures, and unique hash |
| **Icons** | Lucide React | Consistent modern iconography |

---

## 👥 Three Roles & Complete User Workflows

### 1. Volunteer Workflow
- **Profile:** Manage skills, contact details, bio, and causes of interest (`/dashboard/volunteer/profile`).
- **Explore & Apply:** Filter opportunities by cause, location format, and keyword (`/opportunities`). Submit structured application with motivation statement (`ApplyModal`). Duplicate applications are prevented automatically.
- **Hours Tracker:** View verified hours logged by NGOs (`/dashboard/volunteer/history`).
- **Certificates:** Instant view and download of official PDF certificates (`/dashboard/volunteer/certificates`).

### 2. NGO Workflow
- **Profile & Branding:** Manage mission, vision, causes, location, and registration number (`/dashboard/ngo/profile`).
- **Event Creation:** Post new volunteering opportunities with schedule, seat capacity, skills needed, and perks (`/dashboard/ngo/events/new`).
- **Application Management:** Review applicants' motivations, approve or reject with custom feedback (`/dashboard/ngo/applications`). Approving an applicant automatically initializes their attendance slot.
- **Attendance & Hours Verification:** Record attendance and verify hours for volunteers (`/dashboard/ngo/attendance`). Verified hours immediately update the volunteer's profile and accumulated total.
- **Certificate Issuance:** Generate accredited certificates for volunteers who completed events with verified hours (`/dashboard/ngo/certificates`).

### 3. Administrator Workflow
- **Platform Analytics:** Real-time KPI counters, monthly volunteer growth charts, and focus causes distribution (`/dashboard/admin`).
- **NGO Approvals:** Review new NGO registrations, approve verified organizations, or reject applicants (`/dashboard/admin/ngos`).
- **User Governance:** Inspect all user accounts, check accumulated hours, and toggle account status (`/dashboard/admin/users`).
- **Event Monitoring:** Audit active and past initiatives across all organizations (`/dashboard/admin/events`).
- **Certificate Registry:** Full audit log of all issued credentials (`/dashboard/admin/certificates`).

### 4. Public Certificate Verification
- Anyone can verify any certificate at `/verify-certificate/[id]` or by searching any Certificate ID (e.g., `CERT-2026-GEF-1049`).
- Displays authenticated recipient, issuing organization with verified badge, total hours, date of service, and official security hash.

---

## ⚡ Quick Start & Development

### 1. Install Dependencies
```bash
npm install
```

### 2. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 3. Production Build
```bash
npm run build
npm start
```

---

## 🔑 Pre-Configured Demo Accounts (Ready to Test)

You can click any demo account on the login page or use the **Quick Role Switcher** in the top navigation bar:

| Role | Name | Email | Password | Pre-loaded Context |
|---|---|---|---|---|
| **Volunteer** | Sarah Jenkins | `volunteer@community.org` | `volunteer123` | 42 verified hours, 2 certificates, 1 upcoming event |
| **NGO** | Green Earth Foundation | `ngo@greenearth.org` | `ngo123` | 4 hosted events, pending applications, verified attendance logs |
| **Admin** | Alexander Vance | `admin@community.org` | `admin123` | Full access to approve NGOs, govern users, view platform metrics |

---

## ☁️ Firebase Configuration (Optional Production Integration)

To connect to your live Firebase project, create a `.env.local` file using `.env.example`:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_actual_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

The application detects when real Firebase credentials are provided and automatically routes Firebase Auth and Firestore calls accordingly.
