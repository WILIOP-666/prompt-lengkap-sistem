# Project Requirements Document (PRD)

## 1. Project Overview
This project delivers a modern, React-based web dashboard template—named `prompt-lengkap-sistem`—designed specifically for the **Admin** and **Owner** portals of the Student Activity Points & NFC Attendance System. It provides all the building blocks (authentication, navigation, data grids, forms, charts, styling) needed to build 35+ detailed screens such as student lists, class management, attendance reports, manual point adjustments, orders management, and executive analytics. The template connects seamlessly to a shared Supabase backend, letting both this web portal and a separate Flutter mobile app work off the same data without extra wiring.

The core problem it solves is the hundreds of hours of initial setup for an admin interface: configuring React, styling, data fetching, real-time updates, form validation, role-based access, and charting. By using Vite, Tailwind CSS, Shadcn UI, React Hook Form, Zod, TanStack Query, Recharts, and Supabase, this starter accelerates development and enforces best practices. Success is measured by how fast the team can stand up working Admin and Owner dashboards, how maintainable the code remains as features grow, and how reliably it enforces access rules and data integrity.

## 2. In-Scope vs. Out-of-Scope

### In-Scope (Version 1.0)
- Supabase Auth integration with Admin/Owner roles
- Role-based routing and protected routes (React Router)
- Core admin screens:
  - Student List & Detail
  - Class List & Create/Edit
  - Attendance Reports & Live Check-in
  - Manual Points Adjustment
  - Orders Management
  - System Settings
- Core owner screens:
  - Executive Dashboard
  - Points Analytics (Trends, Top Students)
  - Engagement & Attendance Charts
  - Audit Logs
- Real-time updates via Supabase Realtime + TanStack Query
- Form handling with React Hook Form + Zod validation
- Data tables & dialogs via Shadcn UI + Tailwind CSS
- Charting with Recharts
- Light/dark mode via next-themes
- TypeScript types generated from Supabase schema
- Basic responsiveness for desktop and tablets

### Out-of-Scope (Later Phases)
- Student-facing mobile or web UI (handled by separate Flutter app)
- Push notifications or email alerts
- Advanced gamification features (badges, leaderboards)
- Multi-tenant support
- Role creation UI (roles are defined in backend only)
- Internationalization (i18n)
- Comprehensive mobile-first design (beyond basic responsiveness)

## 3. User Flow
An **Admin** or **Owner** lands on the login page and enters their email/password. Supabase Auth verifies credentials and returns a JWT containing a custom claim (`role`: `admin` or `owner`). The React application reads this claim and navigates the user to their respective landing page. Admins see a left-nav sidebar with links for Students, Classes, Attendance, Points, Orders, and Settings. Owners see a similar sidebar but with links for Executive Dashboard, Analytics, and Audit Logs.

Once in the dashboard, a user clicks on a menu item, triggering React Router to load that page’s component. Data is fetched through TanStack Query from Supabase (with caching and background refetching). Tables render via Shadcn UI components, forms use React Hook Form with Zod for schema validation, and charts are drawn with Recharts. Real-time Realtime subscriptions push live updates (e.g., new attendance check-ins) to the relevant widgets. Users can toggle light/dark mode and sign out via a top-bar control.

## 4. Core Features
- **Authentication & RBAC**: Login/logout, protected routes for `admin` and `owner` roles
- **Dashboard Navigation**: Sidebar, top bar, theme switcher, responsive layout
- **Student Management**: List, search, filter, view profiles
- **Class Management**: Create/Edit classes, schedule assignments
- **Attendance Module**: View reports, live check-in screen, export CSV
- **Points Adjustment**: Manual add/subtract points, approval workflows
- **Orders Management**: List merchandise orders, update statuses
- **System Settings**: Configure global parameters, user policies
- **Owner Analytics**: Interactive charts (points, attendance, engagement)
- **Audit Logs**: View history of critical changes
- **Real-time Updates**: Supabase subscriptions + React Query
- **Form Handling**: React Hook Form + Zod for validation & error messages
- **Styling & Theming**: Tailwind CSS, Shadcn UI components, light/dark mode
- **Data Fetching**: TanStack Query for caching, retry, pagination
- **Type Safety**: TypeScript types auto-generated from Supabase schema

## 5. Tech Stack & Tools
- **Frontend**: React 18, Vite, TypeScript
- **Styling**: Tailwind CSS, Shadcn UI (headless UI components)
- **Routing**: react-router-dom
- **Data Layer**: Supabase client, TanStack Query (React Query)
- **Forms & Validation**: React Hook Form, Zod schemas
- **Charts**: Recharts
- **Auth & Real-time**: Supabase Auth, Supabase Realtime subscriptions
- **Theming**: next-themes (light/dark mode)
- **Build & Dev**: Node 16+, Vite HMR, ESLint/Prettier
- **Testing (future)**: Vitest, React Testing Library, Storybook

## 6. Non-Functional Requirements
- **Performance**: Initial page load < 300 ms on 3G, sub-100 ms data refetches when cached
- **Scalability**: Support 1,000 concurrent users/subscriptions
- **Security**: HTTPS only, JWT validation, Supabase RLS policies, CSP headers
- **Compliance**: GDPR-compatible data handling, audit logs retention policy (30 days)
- **Availability**: 99.9% uptime of Supabase + static CDN
- **Usability**: WCAG 2.1 AA accessibility, keyboard navigation, clear validation errors

## 7. Constraints & Assumptions
- Supabase project (URL & anon key) and RLS policies are already configured
- Users have modern browsers (Chrome, Firefox, Edge) on desktop/tablet
- Real-time features depend on Supabase Realtime quotas
- Node 16+ and Yarn/NPM in development environment
- TypeScript types must stay in sync with database schema

## 8. Known Issues & Potential Pitfalls
- **Large Tables**: Rendering thousands of rows may slow the browser. Mitigation: implement server-side pagination and virtualization (e.g., react-window).
- **Subscription Limits**: Realtime channels have quotas. Mitigation: batch updates or switch to polling for less-critical views.
- **Schema Drift**: Supabase schema changes can break generated types. Mitigation: automate type regeneration on CI.
- **Form Complexity**: Overly nested Zod schemas can confuse users. Mitigation: break complex forms into wizards or smaller steps.
- **Role Sync Delays**: JWT role claims change only on re-login. Mitigation: prompt re-authentication after role changes.

---
This PRD provides a crystal-clear reference for building the Admin and Owner portals on top of the `prompt-lengkap-sistem` starter. Subsequent documents (Tech Stack Details, Frontend Guidelines, Backend Structure, File Layout, IDE Rules) can draw directly from these specifications without ambiguity.