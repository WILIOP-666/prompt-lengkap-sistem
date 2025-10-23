# Tech Stack Document

This document explains the technology choices for the **Sistem Poin & Absensi NFC** project in everyday language. It covers our frontend and backend tools, how we deploy and host the app, any external services we rely on, and the steps we’ve taken to keep your data safe and your experience smooth.

## 1. Frontend Technologies

### Mobile App (Flutter)
- **Flutter**
  - A single codebase for both Android and iOS mobile apps.
- **Riverpod**
  - Manages app state (data from the server, user login, etc.) in a clear and predictable way.
- **supabase_flutter**
  - Official Flutter package to connect directly to our Supabase backend (authentication, database, real-time updates).
- **flutter_nfc_kit**
  - Handles NFC card scanning to record attendance when a student taps their card.
- **Zod (via Dart port or custom)**
  - Ensures forms and API inputs are correctly structured before sending them to the server.

These choices give students a fast, responsive mobile experience while making development straightforward:
- Flutter means one codebase for both platforms.
- Riverpod and supabase_flutter simplify data flow and keep our UI in sync with the backend.
- NFC scanning is smoothly integrated via flutter_nfc_kit.

### Web Admin & Owner Dashboards (React)
- **Vite**
  - Super-fast build tool and development server.
- **React**
  - A popular JavaScript library for building user interfaces.
- **Tailwind CSS**
  - Utility-first styling to create custom designs without leaving your HTML.
- **Shadcn UI & Radix UI**
  - Pre-built, accessible components (buttons, modals, tables) that we can customize.
- **TanStack Query (React Query)**
  - Manages data fetching and caching from Supabase, keeping the UI fresh without extra code.
- **React Hook Form**
  - Simplifies form state and validation.
- **Zod**
  - Defines and enforces the exact shape of data submitted via forms.

These tools accelerate our ability to build and maintain over 35 pages of admin interfaces while ensuring consistency and accessibility.

## 2. Backend Technologies

- **Supabase (BaaS)**
  - **PostgreSQL Database**: Stores users, attendance logs, points, events, merchandise, and more.
  - **Authentication**: Manages user signup, login, JWT sessions, and role assignments.
  - **Storage**: Holds any files or images (e.g., event flyers, product photos).
  - **Realtime**: Pushes live updates (attendance streams, low-stock alerts) to web and mobile clients.
- **Edge Functions (Deno + TypeScript)**
  - Custom server-side logic for:
    - `record-attendance`: Validates NFC scans, prevents duplicates, and records check-ins.
    - `calculate-points`: Processes attendance, updates streaks, and adjusts point balances.
    - `redeem-merchandise`: Validates orders, updates inventory, and deducts points.
    - Additional functions for reporting and special features.
- **TypeScript**
  - Provides type safety for our Edge Functions and frontend code, reducing bugs.
- **ESLint & Prettier**
  - Ensures consistent code style and helps catch mistakes early.

These backend choices let us focus on business logic rather than server maintenance, while still giving us flexibility to write our own secure functions.

## 3. Infrastructure and Deployment

- **Version Control: GitHub**
  - All code is stored in Git repositories, enabling collaboration, code review, and history tracking.
- **CI/CD: GitHub Actions**
  - Automated workflows for:
    - Running tests (unit, integration).
    - Linting and formatting checks.
    - Deploying web apps and Edge Functions on every merge.
- **Hosting & Deployment**
  - **Supabase**: Hosts our database, authentication, storage, realtime channels, and Edge Functions—no separate servers needed.
  - **Vercel (or Netlify)**: Recommended for hosting the React-based admin and owner dashboards with automatic deployment from GitHub.

These infrastructure choices ensure that every commit goes through tests and style checks, and that new features land in production quickly and reliably.

## 4. Third-Party Integrations

- **Supabase** (primary BaaS)
- **flutter_nfc_kit** (mobile NFC integration)
- **Push Notifications** (via Supabase Realtime or a service like OneSignal)
  - Informs students about new events, point expirations, and successful redemptions.
- **Analytics & Monitoring** (optional)
  - Tools like Sentry or LogRocket can be added to track errors and user behavior in real time.

These integrations enhance the system by adding NFC scanning, real-time updates, notifications, and insights without building everything from scratch.

## 5. Security and Performance Considerations

- **Authentication & Role-Based Access Control**
  - Supabase Auth issues secure JWTs.
  - Custom claims and Row-Level Security (RLS) policies ensure students, admins, and owners see only their permitted data.
- **Environment Variables**
  - Sensitive keys (Supabase URL, anon/public key, service role key) live in `.env` files, never in source code.
- **Schema Validation**
  - Zod ensures that all incoming data (forms, API calls) matches the expected shape before processing.
- **Caching & Data Freshness**
  - TanStack Query and Riverpod handle caching and background refetch, reducing server load and improving UI responsiveness.
- **Performance Optimizations**
  - Vite’s fast builds and hot module replacement for web.
  - Flutter’s efficient rendering engine on mobile.
- **Testing Strategy**
  - **Edge Functions**: Unit tests via Deno’s built-in test runner.
  - **React Admin**: Component and integration tests with Vitest and React Testing Library.
  - **Flutter App**: Widget tests, unit tests for services, and integration tests for key flows.

These measures keep our system robust, fast, and secure against unauthorized access and data errors.

## 6. Conclusion and Overall Tech Stack Summary

We’ve chosen a mix of modern, well-supported technologies to meet our project goals:
- **Flutter + Riverpod + supabase_flutter** for a unified, performant mobile app.
- **React + Vite + Tailwind + Shadcn UI + TanStack Query** for rich, maintainable web dashboards.
- **Supabase** as our all-in-one backend (database, auth, realtime, storage, and serverless functions).
- **Edge Functions in Deno/TypeScript** for custom business logic.
- **GitHub + GitHub Actions** for version control and automated deployment.
- **Security measures** like JWT-based auth, RLS, schema validation, and secure environment variables.

This stack aligns perfectly with our need for real-time attendance logging, points management, and administrative control—all built on scalable, easy-to-maintain foundations. By reusing a proven React starter for the web panels and leveraging Flutter for the mobile experience, we ensure fast development and a high-quality user journey for students, admins, and owners alike.