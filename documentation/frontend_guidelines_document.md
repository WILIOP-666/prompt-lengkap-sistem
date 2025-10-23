# Frontend Guideline Document

This document outlines the frontend architecture, design principles, and technologies for the **Sistem Poin & Absensi NFC** web application (Admin & Owner dashboards). It’s written in everyday language, so anyone can understand the setup without a deep technical background.

## 1. Frontend Architecture

### 1.1 Overview
- **Framework & Language**: React with TypeScript, powered by Vite for fast builds and live reloads.  
- **UI Components**: Shadcn UI (built on Radix primitives) provides a library of accessible, unstyled components we can theme as needed.  
- **Styling**: Tailwind CSS offers utility-first classes for rapid, consistent styling.  
- **Data Layer**:
  - **Supabase** as our Backend-as-a-Service (database, authentication, storage, real-time).  
  - **TanStack Query** (formerly React Query) for fetching, caching, and synchronizing server data.  
  - **React Hook Form** + **Zod** for schema-driven form validation.  

### 1.2 Scalability & Maintainability
- **Modular Components**: UI pieces live in `src/components/ui`, organized by purpose (buttons, tables, cards).  
- **Type Safety**: TypeScript + Zod schemas ensure data contracts are clear, reducing runtime errors.  
- **Environment Config**: `.env` files isolate secrets (Supabase keys), making it easy to switch between dev, staging, and prod.  
- **Edge Functions**: Business logic lives in Supabase Edge Functions written in TypeScript—reusable and testable.  

### 1.3 Performance
- **Vite** uses ES modules and fast HMR (hot module replacement).  
- **Code Splitting**: Lazy-load major routes/components (via `React.lazy` + `Suspense`).  
- **Tailwind Purge**: Unused CSS classes are removed in production builds.  
- **Caching**: TanStack Query caches API calls, minimizes network requests, and updates data in the background.

## 2. Design Principles

### 2.1 Usability
- Simple, clear interfaces. Each dashboard page focuses on one primary task (e.g., viewing attendance logs, adjusting points).  
- Consistent layouts: headers, side nav, and content areas don’t change position between pages.

### 2.2 Accessibility
- All interactive elements (buttons, links, form inputs) use proper ARIA attributes.  
- Focus indicators and keyboard-navigable components courtesy of Radix UI primitives.  
- Color contrast meets WCAG AA standards.

### 2.3 Responsiveness
- Mobile-first approach: layouts adapt from narrow screens (collapsed sidebar, stacked cards) to wide screens (multi-column grids).  
- Tailwind’s responsive utilities (`sm:`, `md:`, `lg:`) handle breakpoints consistently.

### 2.4 Consistency & Reusability
- A design system built on Shadcn UI components ensures look and feel are uniform.  
- Shared utilities (spacing, typography, shadows) defined once in `tailwind.config.js`.

## 3. Styling and Theming

### 3.1 Styling Approach
- **Tailwind CSS** (utility-first): no custom CSS files—styles come from preconfigured classes.  
- **No BEM/SMACSS** needed, because Tailwind’s approach scales naturally.

### 3.2 Theming
- Defined in `tailwind.config.js` under `theme.extend`: colors, font families, spacing, and border radii.  
- Toggle between light/dark modes using the `dark` variant and a simple context/provider.

### 3.3 Visual Style
- **Overall Style**: Modern flat design with subtle glassmorphism accents (semi-transparent panels with backdrop blur).  
- **Font**: “Inter” for legibility and a contemporary feel (fallback to system sans-serif).  

### 3.4 Color Palette
| Role       | Hex       | Usage                              |
|------------|-----------|------------------------------------|
| Primary    | #4F46E5   | Buttons, links, active states      |
| Secondary  | #10B981   | Success messages, highlights       |
| Accent     | #F59E0B   | Warnings, attention prompts        |
| Danger     | #EF4444   | Errors, destructive actions        |
| Neutral 100| #F3F4F6   | Backgrounds                        |
| Neutral 700| #374151   | Body text, icons                   |

## 4. Component Structure

### 4.1 Organization
- `src/components/ui/`:
  - **Atoms**: Button, Input, Card, AlertDialog, Table.  
  - **Molecules**: FormField (label + input + error), NavItem.  
  - **Organisms**: Layouts (Sidebar + Header), DataTable with filters.

### 4.2 Reusability
- Each component accepts props to customize behavior, styling, and data.  
- Shared hooks (`src/hooks/`) handle common logic (e.g., `useAuth`, `usePagination`).

### 4.3 Benefits of Component-Based Architecture
- Isolated pieces are easier to develop, test, and debug.  
- Updates in one component propagate automatically wherever it’s used.

## 5. State Management

### 5.1 Server State
- **TanStack Query**:
  - Define queries (`useQuery`) for data fetching (attendance logs, user lists).  
  - Mutations (`useMutation`) for actions (grant points, redeem merchandise).  
  - Automatic caching, background refetch, and error handling.

### 5.2 Client State
- **Local State**: Managed in component hooks for UI-specific flags (open/closed dialogs, form drafts).  
- **Global UI State**: React Context or Zustand for theme mode (light/dark) and sidebar collapse.

### 5.3 Authentication State
- `useAuth` hook wraps Supabase’s auth listener, exposing `user`, `role`, and login/logout methods.  
- Protected routes check `user` and `role` before rendering.

## 6. Routing and Navigation

### 6.1 React Router
- **Library**: React Router v6.  
- **Route Setup**: Centralized in `src/App.tsx` or `src/routes/index.tsx`.  
- **Nested Routes**: Layout routes (`/admin`, `/owner`) wrap child pages.

### 6.2 Protected Routes & RBAC
- `ProtectedRoute` component checks authentication and user role; redirects or shows “Not Authorized.”  
- Role-based guards ensure students, admins, and owners only see their designated dashboards.

### 6.3 Sidebar & Breadcrumbs
- **Sidebar**: Dynamic link list generated from a route config array.  
- **Breadcrumbs**: Built from the current path segments for easy navigation context.

## 7. Performance Optimization

### 7.1 Code Splitting & Lazy Loading
- Split by route: each major page is dynamically imported to reduce initial bundle size.  
- Use `React.Suspense` with a spinner fallback.

### 7.2 Asset Optimization
- Serve SVG icons via an icons library (no large image files).  
- Compress images and use modern formats (WebP) when needed.

### 7.3 CSS Purging
- Tailwind’s built-in purge removes unused classes in production.  

### 7.4 Network Efficiency
- TanStack Query deduplicates requests and uses cache time to prevent redundant fetches.  
- Edge Function responses include only necessary fields (lean payloads).

## 8. Testing and Quality Assurance

### 8.1 Automated Testing
- **Unit Tests**: Vitest + React Testing Library for component logic and snapshots.  
- **Integration Tests**: Test data-driven flows (e.g., form submission + API call + UI update).  
- **End-to-End Tests**: Cypress simulates user journeys (login → view attendance → grant points).

### 8.2 Linting & Formatting
- **ESLint** enforces code style and catches bugs early.  
- **Prettier** auto-formats code for consistent styling.

### 8.3 Continuous Integration
- Run tests, lint, and type checks on every pull request.  
- Deploy preview environments for stakeholder review.

## 9. Conclusion and Overall Frontend Summary

We’ve laid out a clear, maintainable, and high-performance frontend guided by modern best practices:
- A **modular React/TypeScript** codebase powered by **Vite**.  
- **Tailwind CSS** + **Shadcn UI/Radix** for a consistent, accessible design system.  
- **TanStack Query** and **React Hook Form + Zod** for reliable data handling and validation.  
- **Supabase** integration (Auth, Database, Storage, Realtime) as our backend backbone.  
- **Robust testing** and **CI pipeline** ensure code quality and reliability.

This setup not only accelerates development of the Admin & Owner dashboards but also serves as a blueprint for any future frontend (including mobile) that needs to connect to the same Supabase backend. Following these guidelines will help the team build a user-friendly, accessible, and scalable system with confidence.