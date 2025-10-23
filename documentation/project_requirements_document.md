# Project Requirements Document (PRD)

## 1. Project Overview

**Sistem Poin Kegiatan Mahasiswa & Absensi NFC** is a mobile-first application that lets students tap an NFC card to record attendance at university events and classes, automatically earn activity points, and redeem those points for merchandise. It also provides a comprehensive web-based admin and owner dashboard for managing schedules, events, NFC card batches, point rules, redemption catalogs, and high-level metrics. The system relies on Supabase for its backend services (database, authentication, storage, real-time updates) and uses Edge Functions for core business logic (attendance recording, point calculation, redemption). 

This project exists to streamline attendance tracking and gamify student participation in campus activities. Key objectives include:  
- **Reliability:** NFC-based check-ins must be accurate and deduplicated.  
- **Scalability:** Support hundreds of simultaneous users across web and mobile.  
- **Security & Data Integrity:** Enforce role-based access control (RBAC) and row-level security (RLS).  
- **Usability:** Provide intuitive mobile UI for students and efficient admin/owner dashboards.  
- **Real-Time Updates:** Instant attendance feeds, live point tallies, and stock alerts.

Success criteria will be measured by 99% uptime, sub-200ms API response times, accurate point calculations, and positive user feedback on ease of use.

---

## 2. In-Scope vs. Out-of-Scope

### In-Scope (MVP Features)
- **Student Mobile App (Flutter):** NFC card scanning, attendance confirmation screen, point balance display, event calendar, merchandise catalog browsing, redemption flow, transaction history.  
- **Admin Dashboard (React + Vite + Shadcn UI):** User management, event scheduling, attendance log viewer with real-time feed, manual point adjustments, merchandise inventory management, low-stock notifications.  
- **Owner Dashboard:** High-level KPIs (total points awarded, redemptions, revenue), promotional event configuration, financial report export.  
- **Authentication & RBAC:** Email/password sign-up & login, JWT sessions, custom claims for `student`, `admin`, `owner` roles, Supabase RLS policies.  
- **Core Edge Functions (Deno + TypeScript):** `record-attendance`, `calculate-points`, `redeem-merchandise`, `generate-custom-claims`.  
- **Real-Time:** Supabase Realtime channels for attendance streams and stock alerts.  
- **Schema-Driven Validation:** Zod schemas in Edge Functions and React forms.

### Out-of-Scope (Future Phases)
- Offline mode or local caching for mobile.  
- Payment gateway integration (for paid features or purchases).  
- Social sharing or in-app messaging beyond basic push/web notifications.  
- Multi-campus or multi-organization support.  
- Advanced analytics (e.g., ML-driven engagement predictions).  
- PDF/XLSX report generation on mobile.  

---

## 3. User Flow

A new student installs the Flutter mobile app and signs up with their university email. Once logged in, they navigate to the **Scan** screen, tap their NFC card on the phone, and see an attendance confirmation message with timestamp and points earned. They can then switch to the **Points** tab to view their total balance, past attendance, leaderboard position, and **Catalog** to browse items. When they pick an item, they tap **Redeem**, confirm the transaction, and see an updated balance. Redemption history is available under **Transactions**.

An administrator logs into the React-based web dashboard, lands on the **Attendance Feed** page showing real-time check-ins. From the sidebar, they visit **Events** to schedule new sessions, **Users** to enroll students or manage roles, and **Points** to manually adjust balances for special cases. They get low-stock alerts under **Merchandise** and can update item inventory. An owner accesses the **Analytics** section to review KPIs, configure promotions, and export a CSV of financial metrics.

---

## 4. Core Features

- **Authentication & Role Management**  
  • Email/password sign-up, login, and password reset  
  • JWT sessions with Supabase custom claims  
  • RLS policies for `students`, `admins`, and `owners`

- **NFC Attendance Logging**  
  • Flutter integration using `flutter_nfc_kit`  
  • `record-attendance` Edge Function: validate UID, verify enrollment, timestamp entry  
  • Deduplication logic per event/session  
  • Real-time feed via Supabase Realtime

- **Points Engine**  
  • `calculate-points`: batch processing of new attendance, streak bonuses, manual overrides  
  • Audit log of all point transactions

- **Merchandise Catalog & Redemption**  
  • Catalog CRUD in admin dashboard  
  • `redeem-merchandise` Edge Function: validate stock and balance, decrement inventory, update student balance  
  • Low-stock notifications in real time

- **Admin Dashboard**  
  • 20+ pages: Attendance Feed, User Management, Event Scheduling, Points Adjustments, Merchandise, Settings  
  • Declarative data fetching with TanStack Query  
  • Form validation with React Hook Form + Zod

- **Owner Dashboard**  
  • Metrics overview, revenue & cost breakdown, promotional tools  
  • CSV export of financial reports

- **Real-Time Notifications**  
  • Supabase Realtime channels for attendance, stock alerts  
  • Push notifications to mobile (e.g., point expiry, new event announcement)

- **Validation & Error Handling**  
  • Zod schemas for all input data  
  • Clear, friendly error codes/messages from Edge Functions

---

## 5. Tech Stack & Tools

- **Mobile Frontend:** Flutter (Dart), `flutter_nfc_kit`, Riverpod for state management, `http` or Supabase Dart client for API calls.  
- **Web Admin & Owner Frontend:** React, Vite, TypeScript, Shadcn UI (Radix primitives + Tailwind CSS), TanStack Query, React Hook Form, Zod.  
- **Backend:** Supabase (PostgreSQL, Auth, Storage, Realtime), Supabase Edge Functions (Deno + TypeScript).  
- **Validation:** Zod (shared schemas between Edge Functions and React).  
- **Testing:** Deno test runner for Edge Functions, Flutter widget/unit tests, React Testing Library + Vitest.  
- **CI/CD:** GitHub Actions for linting, tests, and deployments.  
- **Dev Tools:** ESLint, Prettier, `dotenv` for env var management, `supabase-cli` for migrations.

---

## 6. Non-Functional Requirements

- **Performance:**  
  • API responses & edge function execution <200ms under normal load.  
  • Real-time updates latency <1s.  
- **Scalability:**  
  • Support 500+ concurrent mobile users and 50+ admin sessions.  
- **Security & Compliance:**  
  • HTTPS/TLS everywhere.  
  • JWT authentication, RLS for all tables.  
  • Environment variables for secrets.  
  • GDPR-style data handling: user data encryption in transit.  
- **Availability:**  
  • 99% uptime SLA for core APIs.  
- **Usability & Accessibility:**  
  • Mobile UI: WCAG AA contrast, screen-reader labels.  
  • Web UI: keyboard navigation, ARIA roles.

---

## 7. Constraints & Assumptions

- **Supabase Availability:** Relies on Supabase Edge Functions (Deno) in the chosen region.  
- **NFC Hardware:** Assumes student devices support ISO 14443-based NFC.  
- **Internet Connectivity:** Real-time features require continuous network access.  
- **Card Enrollment:** Each student has a pre-issued NFC card linked to their account.  
- **Single Campus:** Initial rollout covers one campus; multi-campus support deferred.

---

## 8. Known Issues & Potential Pitfalls

- **API Rate Limits:** Supabase free tier rate limits could throttle real-time channels.  
  *Mitigation:* Monitor usage, upgrade plan, implement exponential backoff.  
- **Race Conditions on Redemption:** Simultaneous redemption requests may oversell inventory.  
  *Mitigation:* Use database transactions in Edge Function, lock rows, re-validate stock.  
- **NFC Scan Inconsistencies:** Different Android/iOS behaviors in `flutter_nfc_kit`.  
  *Mitigation:* Thorough device testing, fallback messages, retry logic.  
- **Data Schema Drift:** Shared Zod schemas must stay in sync between frontends and Edge Functions.  
  *Mitigation:* Extract schemas to a shared package or generate code from a single source of truth.  
- **Erroneous Check-Ins:** Users tapping outside scheduled windows.  
  *Mitigation:* Edge Function enforces session time boundaries and returns clear error messages.


---

This PRD captures all essential requirements and architecture decisions for the **Sistem Poin Kegiatan Mahasiswa & Absensi NFC** project. It provides a solid foundation for subsequent technical documents—Tech Stack, Frontend Guidelines, Backend Structure, App Flow, File Structure, and IDE rules—ensuring that an AI-driven development pipeline can proceed without ambiguity.