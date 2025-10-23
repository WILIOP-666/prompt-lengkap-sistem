# Frontend Guideline Document

This document explains, in simple terms, how our React-based admin and owner dashboard works. It covers the architecture, design ideas, styling, components, state handling, routing, performance tricks, testing, and wraps up with a quick summary. Anyone—even without a deep technical background—should be able to follow these guidelines.

---

## 1. Frontend Architecture

**Overview**
- We built the dashboard as a Client-Side Rendered (CSR) React application.
- Vite powers our build tool and development server, giving us very fast hot-reload times.
- Supabase handles authentication, database reads/writes, and real-time updates.
- TanStack Query (formerly React Query) handles data fetching, caching, and synchronization.
- React Hook Form plus Zod ensure forms are easy to build and validate.
- Shadcn UI provides a library of unstyled, accessible components we style with Tailwind CSS.
- Recharts is used for charts on the Owner analytics screens.
- next-themes manages light/dark mode switching.
- TypeScript runs throughout, keeping our code type-safe and catch­ing mistakes early.

**Scalability & Maintainability**
- Component-based design (every UI piece is its own React component) makes it easy to add or change features.
- Centralized API (in `src/services/`) isolates all Supabase calls, so if our backend changes, we update in one place.
- Custom hooks (`src/hooks/`) encapsulate data logic, keeping UI files clean.

**Performance**
- Vite’s native ES modules provide super-fast builds and HMR (Hot Module Replacement).
- TanStack Query caches and deduplicates network requests.
- Tailwind CSS’s tree-shaking removes unused styles, keeping CSS small.
- We use lazy loading and code splitting (via `React.lazy()` and dynamic imports) for heavy pages and charts.

---

## 2. Design Principles

We follow a few core ideas:

1. **Usability**: Interfaces are simple, labels are clear, and workflows map directly to real-world admin tasks (e.g., approving attendance, adjusting points).
2. **Accessibility**: We use semantic HTML, ARIA labels on dialogs/forms, and keyboard-friendly components from Shadcn UI.
3. **Responsiveness**: Every page looks good on desktop and scales down gracefully. Tailwind’s responsive utilities (`sm:`, `md:`, `lg:`) help us adapt layouts.
4. **Consistency**: Shared styles, colors, and spacing are defined in one place (Tailwind config), so all pages feel like part of the same app.
5. **Performance-First**: We minimize blocking scripts, lazy-load heavy components, and rely on client-side caching to give instant feedback.

These principles guide every screen—from the student list table to the owner’s analytics charts.

---

## 3. Styling and Theming

**Approach & Tools**
- Utility-first CSS with **Tailwind CSS**—we write small classes (`px-4 py-2 text-sm`) rather than big custom CSS files.
- We don’t follow BEM or SMACSS; Tailwind’s built-in system covers naming, nesting, and media queries.
- **next-themes** toggles light/dark mode by switching CSS custom properties at runtime.

**Look & Feel**
- Style: Modern flat design with subtle shadows for depth—think clean cards, crisp lines, and plenty of whitespace.
- Color Palette:
  • Primary (indigo): #4F46E5
  • Secondary (emerald): #10B981
  • Accent (amber): #F59E0B
  • Neutral Light: #F3F4F6
  • Neutral Dark: #111827
  • Success: #10B981  
  • Error: #EF4444
  • Info: #3B82F6

**Typography**
- Font Family: `Inter`, fallbacks: `system-ui, -apple-system, BlinkMacSystemFont, sans-serif`.
- Text sizes and line-heights come from Tailwind’s default theme, adjusted in `tailwind.config.js` as needed.

---

## 4. Component Structure

**Organization**
- `src/components/ui/`: Reusable building blocks (tables, forms, dialogs, inputs, sidebars).
- `src/pages/`: Top-level screens organized by role and feature (e.g., `admin/dashboard`, `owner/analytics`).
- `src/hooks/`: Custom hooks wrapping TanStack Query and Supabase calls (e.g., `useStudentList`, `useRealtimeAttendance`).
- `src/services/`: All direct Supabase logic (queries, inserts, updates). Keeps API calls out of UI files.
- `src/types/`: TypeScript interfaces generated from our Supabase schema.

**Why Components Matter**
- Reusable code: one table component powers student lists, order management, and logs.
- Clear separation: each component does one thing, making bugs easier to find.
- Faster development: new pages are just assembling existing pieces and adding a bit of custom code.

---

## 5. State Management

**Server State**
- Handled by **TanStack Query**. We define queries (e.g., `useQuery(['students'], fetchStudents)`) that cache, refetch, and keep data in sync automatically.

**Client State**
- Local state (form fields, toggle flags) uses React’s `useState` or `useReducer` inside components.
- Global app settings (theme, user role) use React Context or the built-in context provided by `next-themes` and Supabase Auth.

This split ensures data from the server stays fresh without manual loading flags everywhere.

---

## 6. Routing and Navigation

**Library**
- We use **react-router-dom** for client-side routing.

**Structure**
- `src/App.tsx` defines our `<BrowserRouter>` and top-level routes.
- Protected routes wrap admin/owner screens—users without the right role get redirected to login or an error page.
- Nested routes group related screens, for example:
  ```
  /admin/
    dashboard
    classes
    attendance
  /owner/
    analytics
    settings
  ```

**Navigation**
- A sidebar component reads the user’s role (from Supabase Auth) and conditionally shows menu items.
- Breadcrumbs and page titles help users know where they are at a glance.

---

## 7. Performance Optimization

Key strategies:

1. **Vite Build**: ES module imports and fast bundling keep dev cycles snappy.
2. **Code Splitting**: `React.lazy()` + `Suspense` for large pages, especially analytics charts.
3. **Tree Shaking**: Unused code is removed automatically in production.
4. **Tailwind Purge**: Only the CSS classes we actually use make it into the final bundle.
5. **TanStack Query Caching**: Prevents redundant network calls.
6. **Image & Asset Optimization**: Serve SVGs or optimized PNG/JPEG; leverage browser caching.

Together, these optimizations ensure the dashboard feels fast, even with large data sets and many charts.

---

## 8. Testing and Quality Assurance

**Unit Tests**
- Tool: **Vitest**  
- Scope: Utility functions, custom hooks, service methods in `src/services/`.

**Integration Tests**
- Tool: **React Testing Library**  
- Scope: Key components and pages (forms, tables, protected routes).

**End-to-End (E2E) Tests**
- Recommended: **Cypress** or **Playwright**  
- Scope: Critical user flows (login, view student list, submit form, switch theme).

**Component Documentation**
- **Storybook** for interactive, isolated component development and visual regression checks.

**Linting & Formatting**
- ESLint + Prettier enforce code style and catch errors before they reach production.

---

## 9. Conclusion and Overall Frontend Summary

This guideline lays out every piece of our frontend setup:

- A React + Vite base for fast feedback and builds
- Supabase for auth, database, and real-time
- TanStack Query for data fetching and caching
- Tailwind CSS + Shadcn UI for flexible, consistent styling
- React Hook Form + Zod for rock-solid forms
- Recharts for data visualization
- react-router-dom for protected routes
- next-themes for light/dark mode
- TypeScript and strong testing (Vitest, React Testing Library, E2E)

Together, these choices create a maintainable, performant, and user-friendly admin portal that scales to 35+ screens with complex data needs. By following these guidelines, any developer can quickly onboard, build new features, and deliver a polished, professional experience for both Admin and Owner users.