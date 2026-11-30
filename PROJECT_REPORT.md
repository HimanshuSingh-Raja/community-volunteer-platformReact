# Project Technical Report – ImpactBridge (Community Volunteer Platform)

**Project Directory:** `/Users/himanshu/Downloads/58. Community Volunteer Platform`  
**Language / Runtime:** JavaScript (ES6+) + React 18 + Next.js 14 (App Router)

---

## 1. Tech Stack & Packages Used (`package.json`)

| Category | Package / Tool | Version | Purpose in Project |
|---|---|---:|---|
| **Framework** | `next` | `^14.2.15` | App Router, Middleware route protection, SSR/Static builds |
| **UI Library** | `react`, `react-dom` | `^18.3.1` | Functional JSX components, Hooks (`useState`, `useEffect`, `useMemo`, `useRef`, `useContext`) |
| **Language** | JavaScript (ES6+) | — | `.js` and `.jsx` across all pages, components, hooks, context, and services (configured via `jsconfig.json`) |
| **Styling** | `tailwindcss`, `postcss`, `autoprefixer` | `^3.4.14` | Utility-first responsive UI with custom theme colors (`primary`, `forest`, `accent`, `neutral`) |
| **Backend / BaaS** | `firebase` | `^10.14.1` | Firebase Authentication (Email/Password, Google OAuth, Password Reset) & Cloud Firestore (`onSnapshot`, CRUD) |
| **Charts & Analytics** | `recharts` | `^2.13.0` | Bar charts & Pie charts on Volunteer, NGO, and Admin dashboards |
| **PDF Generation** | `jspdf` | `^2.5.2` | Client-side landscape A4 certificate PDF generation & download |
| **Icons** | `lucide-react` | `^0.453.0` | UI icons across navigation, cards, modals, and dashboards |
| **Effects** | `canvas-confetti` | `^1.9.4` | Installed dependency in `package.json` |
| **Linting** | `eslint`, `eslint-config-next` | `^8.57.1` / `^14.2.15` | Code quality & Next.js Core Web Vitals checks |

---

## 2. Architecture & Data Layer

1. **Authentication & Session Management (`src/context/AuthContext.jsx`, `src/middleware.js`)**
   - Supports Email/Password login & signup, Google Sign-In (`GoogleAuthProvider`, `signInWithPopup`) with role selection (`GoogleRoleModal`), and password reset (`sendPasswordResetEmail`).
   - Falls back cleanly to local demonstration mode when real Firebase credentials are not present in `.env.local`.
   - Cookie (`cvp_session_role`) + Next.js Middleware (`src/middleware.js`) enforces role boundaries on `/dashboard/volunteer/*`, `/dashboard/ngo/*`, and `/dashboard/admin/*`.

2. **Database & Real-Time Sync (`src/lib/firebase.js`, `src/lib/firestoreService.js`, `src/lib/store.js`, `src/lib/realtimeSync.js`, `src/hooks/useRealtime.js`)**
   - **Cloud Firestore Collections (8):** `users`, `ngos`, `campaigns`, `applications`, `attendance`, `volunteerHours`, `certificates`, `notifications`.
   - **Firestore Security Rules (`firestore.rules`):** Role-based read/write rules preventing self-elevation to `admin`, locking NGO self-verification, and making certificates immutable once issued.
   - **Local Resilient Store + Cross-Tab Sync:** `localStorage` (`cvp_*_v1` keys) backed by `INITIAL_*` seed data (`src/lib/mockData.js`) and `BroadcastChannel` (`impactbridge_realtime_bus`) + storage events for instant UI updates across tabs/components.

3. **PDF Certificate & Verification System (`src/lib/pdfGenerator.js`, `src/components/common/CertificateCard.jsx`)**
   - Generates printable landscape A4 PDF certificates with unique Certificate ID (`CERT-YYYY-...`), verification code, NGO signatory details, and verified hours.
   - Public verification registry at `/verify-certificate` and `/verify-certificate/[id]`.

---

## 3. Application Routes & Features

### Public & Authentication Routes
- `/` — Landing page with hero search, live platform stats, upcoming drives, "How It Works", featured NGOs, testimonials (`src/app/page.jsx`)
- `/opportunities` — Browse, keyword search, filter by category, format (`on-site`/`remote`/`hybrid`), date, and open seats (`src/app/opportunities/page.jsx`)
- `/opportunities/[id]` — Opportunity details, seat progress bar, host NGO preview, and `ApplyModal` (`src/app/opportunities/[id]/page.jsx`)
- `/ngos` & `/ngos/[id]` — Verified NGO directory & organization profile pages
- `/verify-certificate` & `/verify-certificate/[id]` — Public certificate lookup & PDF download
- `/auth/login`, `/auth/signup`, `/auth/forgot-password` — Authentication pages

### Volunteer Dashboard (`/dashboard/volunteer`)
- `/dashboard/volunteer` — Verified hours KPIs, monthly hours Recharts bar chart, latest credential card, registered opportunities table
- `/dashboard/volunteer/profile` — Edit name, phone, gender, location, bio, and skill tags
- `/dashboard/volunteer/history` — Verified hours ledger & application status history
- `/dashboard/volunteer/certificates` — Earned certificate gallery with PDF download & public verification links

### Organization / NGO Dashboard (`/dashboard/ngo`)
- `/dashboard/ngo` — Organization stats, volunteer participation bar chart, pending applications quick-review queue
- `/dashboard/ngo/events` & `/dashboard/ngo/events/new` — Create, edit, and delete volunteering opportunities
- `/dashboard/ngo/applications` — Filter & approve/reject volunteer applications with review remarks
- `/dashboard/ngo/attendance` — Verify volunteer attendance, log verified hours, and add feedback notes
- `/dashboard/ngo/certificates` — Issue verified digital certificates to eligible volunteers
- `/dashboard/ngo/profile` — Update NGO branding, mission, vision, and contact info

### Admin Dashboard (`/dashboard/admin`)
- `/dashboard/admin` — Platform KPIs, monthly hours bar chart, category breakdown pie chart, Cloud Firestore seed/sync/reset controls, pending NGO approvals queue
- `/dashboard/admin/ngos` — Approve/reject/review NGO registrations
- `/dashboard/admin/users` — Manage users and toggle active/suspended status
- `/dashboard/admin/events` — Monitor and moderate all platform events
- `/dashboard/admin/certificates` — Platform-wide certificate audit registry
