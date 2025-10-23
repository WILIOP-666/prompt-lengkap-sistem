# Tech Stack Document

This document explains the technology behind the **Admin and Owner Web Dashboards** for the “Sistem Poin Kegiatan Mahasiswa & Absensi NFC” project. It’s written in everyday language so that everyone—from students to stakeholders—can understand why we chose each tool and how they work together.

## 1. Frontend Technologies
These are the building blocks of what users see and interact with in their web browsers.

- **React 18**
  - A popular JavaScript library for building web interfaces.
  - Lets us create reusable pieces of UI (called components) so pages stay consistent and easy to update.

- **Vite**
  - A modern build tool that starts up quickly and updates changes instantly when we code.
  - Helps developers work faster by reducing wait times during development.

- **Tailwind CSS**
  - A styling tool that provides ready-made classes for colors, spacing, and layout.
  - Ensures all pages look polished and uniform without writing custom CSS from scratch.

- **Shadcn UI**
  - A set of unstyled, headless UI components (tables, dialogs, forms).
  - Lets us fully control the look and feel while speeding up component creation.

- **React Hook Form & Zod**
  - React Hook Form: Makes creating forms (for data entry) smooth and efficient.
  - Zod: Validates user input against clear rules, preventing mistakes before they reach the server.

- **TanStack Query (React Query)**
  - Manages fetching, caching, and syncing data from the backend.
  - Gives fast, up-to-date information on dashboards without manual page refreshes.

- **Recharts**
  - A charting library for drawing graphs and analytics visuals.
  - Powers the Owner’s dashboard with interactive charts for attendance, points trends, and more.

- **next-themes**
  - Enables easy switching between light and dark modes in the dashboard.
  - Improves usability for different lighting environments.

- **React Router DOM**
  - Handles page navigation and “protected routes” for Admin and Owner screens.
  - Ensures only the right people see the right pages based on their role.

## 2. Backend Technologies
These tools power the server side, store data, and run the logic behind the scenes.

- **Supabase** (PostgreSQL, Auth, Storage, Edge Functions)
  - Hosts our database (PostgreSQL) where student, attendance, and points data live.
  - Manages user signup, login, and role assignment (Admin, Owner, Student).
  - Offers real-time data updates so dashboards reflect changes instantly.
  - Provides serverless functions (Edge Functions) for custom operations like re-checking user achievements.

- **Supabase Row Level Security (RLS)**
  - Ensures each user can only read or write the data they are allowed to.
  - Protects sensitive information at the database level.

- **Custom API Service Layer**
  - A collection of JavaScript functions that wrap Supabase calls.
  - Keeps data-access code organized and reusable (e.g., `getClasses()`, `updateOrderStatus()`).

## 3. Infrastructure and Deployment
How we store our code, build it, and make it available online.

- **Version Control: Git & GitHub**
  - Tracks all code changes and lets multiple developers collaborate safely.
  - Hosts the repository, issue tracking, and code reviews.

- **CI/CD: GitHub Actions**
  - Automatically runs tests and code quality checks on every code update.
  - Deploys the latest version to hosting when changes pass all checks.

- **Hosting: Vercel** (or Netlify)
  - Serves the web application to users around the world.
  - Optimizes for performance with built-in caching and global Content Delivery Network (CDN).

- **Monorepo-friendly Setup**
  - Uses a `components.json` file to manage all UI components centrally.
  - Makes it easy to add or update components without breaking the rest of the app.

## 4. Third-Party Integrations
External services that enhance and extend our application’s capabilities.

- **Supabase** (as both backend and realtime service)
- **Recharts** for charts and visualizations
- **Storybook**
  - A standalone tool where developers can build, test, and document UI components in isolation.
  - Helps ensure all 35+ screens look and work as expected before they go live.

- **Vitest**
  - A fast testing framework for unit tests of our hooks, service functions, and components.

## 5. Security and Performance Considerations
Measures we put in place to protect data and deliver a smooth user experience.

- **Authentication & Authorization**
  - Supabase Auth issues secure JSON Web Tokens (JWT) for logged-in users.
  - React Router checks each user’s token and role before showing protected pages.

- **Data Protection**
  - All communication between the browser and server uses HTTPS.
  - Database-level Row Level Security ensures proper data access control.

- **Performance Optimizations**
  - **Vite** delivers quick builds and instant updates in development.
  - **TanStack Query** caches data and only refetches when necessary.
  - **Code Splitting & Lazy Loading** loads only the code needed for each page.

- **Real-time Updates**
  - Supabase subscriptions push changes (like new attendance records) directly to the UI.

## 6. Conclusion and Overall Tech Stack Summary

By combining these technologies, we built a powerful, flexible, and secure web dashboard that meets the complex needs of both Admins and Owners:

- A **modern frontend** stack (React, Vite, Tailwind, Shadcn UI) for fast, modular UI development.
- A **reliable backend** (Supabase with PostgreSQL and Edge Functions) that handles data storage, real-time updates, and authentication.
- A **robust infrastructure** (GitHub Actions, Vercel) that ensures smooth deployments and continuous quality checks.
- **Third-party tools** (Recharts, Storybook, Vitest) that speed up development and maintain high standards.
- **Security measures** (HTTPS, RLS, JWT) to keep user data safe and private.

This tech stack supports rapid development of over 35 admin screens and owner analytics dashboards while maintaining strong performance, security, and ease of maintenance. It perfectly aligns with the goals of the “Sistem Poin Kegiatan Mahasiswa & Absensi NFC” project by giving you a single, unified platform for managing users, attendance, and points.