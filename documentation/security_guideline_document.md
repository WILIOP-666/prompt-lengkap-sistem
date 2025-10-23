# Security Guidelines for `prompt-lengkap-sistem`

This document outlines recommended security best practices tailored for the `prompt-lengkap-sistem` React/Supabase admin dashboard starter template. Adhering to these guidelines will help ensure that your Admin and Owner portals are robust, resistant to attacks, and protect sensitive data by design.

---

## 1. Authentication & Access Control

- **Enforce Supabase Auth for All Routes**  
  • Protect every route (_frontend and API_) with Supabase session checks.  
  • Redirect unauthorized users to a secure login page.

- **Role-Based Access Control (RBAC)**  
  • Define `user`, `admin`, and `owner` roles in Supabase JWT custom claims (`get_user_role`).  
  • Implement protected routes in `react-router-dom` that verify the role before rendering pages.  
  • Deny or hide UI components based on role (e.g., only `owner` sees financial reports).

- **Secure Session Management**  
  • Use Supabase’s secure, HttpOnly cookies or localStorage with strict `SameSite` attributes.  
  • Enforce idle and absolute session timeouts in your Supabase project settings.  
  • Provide a clear “Logout” flow that revokes tokens and clears client state.

- **Multi-Factor Authentication (MFA)**  
  • Consider enabling Supabase’s OTP or TOTP MFA for all Admin/Owner logins.  
  • Require MFA when modifying sensitive settings (e.g., changing access levels).

---

## 2. Input Handling & Processing

- **Server-Side Validation**  
  • Always validate and sanitize inputs in Edge Functions or RPC calls; do not trust client-side Zod alone.  
  • Use prepared statements or the Supabase client library to prevent SQL injection.

- **Zod Schema Enforcement**  
  • Define strict Zod schemas for every form (`user`, `attendance`, `points`).  
  • Reject or sanitize unexpected fields before calling Supabase APIs.

- **Prevent Cross-Site Scripting (XSS)**  
  • Escape or sanitize any user-generated content rendered in tables, dialogs, or chart tooltips.  
  • Apply React’s built-in escaping by avoiding `dangerouslySetInnerHTML` whenever possible.  
  • Add a Content-Security-Policy (CSP) header via Supabase Edge Functions or your hosting provider.

- **Secure File Uploads**  
  • Validate file type, size, and extension on both client and server.  
  • Store uploads in a private Supabase Storage bucket with signed URLs.  
  • Scan files for malware before generating access URLs.

---

## 3. Data Protection & Privacy

- **Transport Layer Security**  
  • Enforce HTTPS (TLS 1.2+) for all client-to-Supabase and Edge Function communication.  
  • Redirect HTTP to HTTPS on production domains.

- **Encryption at Rest**  
  • Leverage Supabase’s default PostgreSQL encryption at rest.  
  • Do not store PII or credentials in plaintext within the codebase or environment files.

- **Secrets Management**  
  • Use environment variables for Supabase URL and anon/service keys.  
  • Restrict access to `.env` files and CI/CD variables.  
  • Rotate keys periodically and after any suspected compromise.

- **Data Minimization & Masking**  
  • Return only required fields in your Supabase queries (use `select` projections).  
  • Mask or redact PII in audit logs and error messages.

---

## 4. API & Service Security

- **Edge Functions & RPC**  
  • Validate the user’s session and role server-side for each Edge Function.  
  • Grant only the minimal Supabase role (e.g., `authenticated`) required by your function logic.

- **Rate Limiting & Throttling**  
  • Implement per-IP or per-user rate limiting in your Edge Functions or via your hosting platform.  
  • Protect login and sensitive endpoints from brute–force attacks.

- **CORS Policies**  
  • Configure CORS to allow only your admin domain(s).  
  • Disable wildcard origins and restrict methods to those you use (`GET`, `POST`, `PUT`, `DELETE`).

- **API Versioning**  
  • Embed version prefixes (`/v1/…`) in Edge Function URLs.  
  • Deprecate old versions with warnings and migration guides.

---

## 5. Web Application Security Hygiene

- **Security Headers**  
  • Set in hosting layer or via middleware:  
    - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`  
    - `X-Content-Type-Options: nosniff`  
    - `X-Frame-Options: DENY`  
    - `Referrer-Policy: no-referrer`  
    - `Content-Security-Policy` to restrict scripts, styles, and frames.

- **Anti-CSRF**  
  • Use Supabase’s built-in CSRF protection for form submissions.  
  • For custom fetch calls, include anti-CSRF tokens in headers and validate server-side.

- **Secure Cookies**  
  • If using cookies for session tokens, set `HttpOnly`, `Secure`, and `SameSite=Strict` attributes.

- **Client-Side Storage**  
  • Avoid storing sensitive tokens or PII in `localStorage` or `sessionStorage`.  
  • Use in-memory state or secure cookies for session management.

- **Subresource Integrity (SRI)**  
  • Apply SRI for any third-party scripts or stylesheets loaded from CDNs.

---

## 6. Infrastructure & Configuration Management

- **Secure Hosting Configuration**  
  • Disable directory listing and default error pages.  
  • Restrict access to admin panels via Web Application Firewall (WAF) or IP allow-list if feasible.

- **Environment Configuration**  
  • Maintain separate secrets and Supabase projects for development, staging, and production.  
  • Enforce branch-based deployment pipelines with manual approvals for production.

- **Dependency Updates**  
  • Enable automated vulnerability scanning (e.g., GitHub Dependabot).  
  • Review and test updates in staging before merging to main.

- **Disable Debug in Production**  
  • Ensure React is built in production mode (`NODE_ENV=production`).  
  • Remove debugging console logs and verbose tracing.

---

## 7. Dependency Management

- **Lockfiles**  
  • Commit `package-lock.json` or `yarn.lock` to ensure deterministic installs.

- **Vet Third-Party Libraries**  
  • Use only actively maintained packages.  
  • Audit new dependencies for known CVEs before installation.

- **Minimize Footprint**  
  • Remove unused UI components from Shadcn UI to reduce bundle size.  
  • Tree-shake and code-split with Vite for on-demand loading.

---

By following these security guidelines, you will build upon the modern `prompt-lengkap-sistem` starter structure while enforcing best-in-class protections for your Admin and Owner dashboards. Regularly review and update security controls as your application and threat landscape evolve.