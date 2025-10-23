# Security Guidelines for `Sistem Poin & Absensi NFC`

This document describes the security-by-design principles and best practices for the **Sistem Poin Kegiatan Mahasiswa & Absensi NFC** project. It covers all layers—from authentication and API design through frontend and infrastructure—to ensure a robust, maintainable, and secure system.

---

## 1. Secure Architecture Overview

- **Defense in Depth**: Multiple layers (frontend, API/Edge Functions, database) each enforce security controls.
- **Least Privilege**: Supabase service roles, database users, and API tokens carry only the permissions they need.
- **Secure Defaults**: All new tables, functions, and endpoints start with the most restrictive policies; open up only as required.
- **Fail Securely**: Edge Functions and client code handle errors without exposing internal details.

---

## 2. Authentication & Access Control

### 2.1 Supabase Auth Configuration
- Enforce **strong password policies** (min length, complexity) in Supabase Auth settings.
- Enable **email confirmations** and **password reset flows**.
- Require **unique salts** and **bcrypt/Argon2** for password hashing (managed by Supabase).
- Turn on **Multi-Factor Authentication (MFA)** for admin and owner accounts.

### 2.2 JWT & Session Management
- Validate the JWT `exp` claim on every request; reject expired tokens.
- Use **HS256/RS256** algorithms—never allow `alg: none`.
- Rotate JWT signing keys periodically and store them in a secure Vault (e.g., AWS Secrets Manager).
- Set short-lived JWTs with refresh tokens for long sessions; enforce absolute and idle timeouts.

### 2.3 Role-Based Access Control & Row-Level Security
- Define roles: `student`, `admin`, `owner` in a dedicated `user_roles` table.
- Attach custom claims via Supabase’s JWT hook to assert role membership.
- Implement **Row-Level Security (RLS)** policies on each table:
  - Students see **only their own** attendance, points, redemptions.
  - Admins see **data scoped to their institution or event**.
  - Owners see **global metrics** and financial data.
- Test all RLS policies with both positive and negative test cases.

---

## 3. Input Handling & Validation

### 3.1 Schema-Driven Validation
- Use **Zod** schemas in Edge Functions and React admin panels to validate incoming JSON.
- Mirror these schemas in the Flutter app (using `json_serializable` + `freezed` or `functional_data` with `dartz`) to enforce consistency.

### 3.2 Prevent Injection Attacks
- Always call Supabase from Edge Functions or services—**never embed raw SQL** in the client.
- Use Supabase client query builders or parameterized queries in Edge Functions.
- Validate and sanitize all query parameters and request bodies.

### 3.3 File & NFC Data Handling
- If accepting file uploads (e.g., user profile images):
  - Validate file type, size, and content.
  - Store files in Supabase Storage with restricted ACL.
  - Scan uploads for malware.
- For NFC card UIDs:
  - Validate UID format with a strict regex.
  - Reject malformed or unknown UIDs early.

---

## 4. Secure Communication & Data Protection

### 4.1 Transport Layer Security
- Enforce **TLS 1.2+** for:
  - All API endpoints (Edge Functions).
  - Supabase connections.
  - The React admin panel (via HTTPS).
- Redirect HTTP `→` HTTPS and use HSTS headers.

### 4.2 Encryption at Rest
- Supabase-managed PostgreSQL uses disk encryption by default.
- For additional secrets (e.g., external API keys), use a **Secrets Manager** instead of `.env` in CI/CD.

### 4.3 Sensitive Data Handling
- Do **not** log PII or secret keys. Mask or redact them in application logs.
- Implement structured logging (e.g., JSON) with log levels (ERROR, WARN, INFO).
- Rotate sensitive credentials periodically.

---

## 5. API & Edge Function Security

### 5.1 Endpoint Hardening
- Validate HTTP methods (GET, POST, PUT, DELETE) explicitly per route.
- Return **least-privileged** data; avoid over-fetching fields.
- Implement **rate limiting** (using Supabase Edge middleware or third-party proxies) to mitigate brute-force and DoS attacks.

### 5.2 Error Handling
- Return generic error messages to clients (e.g., "Invalid request"), while logging details server-side.
- Use consistent error codes and structures for the Flutter app to parse.

### 5.3 Realtime Channels Security
- Authenticate Realtime subscriptions using user JWTs.
- Validate channel names against allow-lists (e.g., `attendance:{event_id}`) to prevent unauthorized data leaks.

---

## 6. Frontend Security (Flutter & React Admin)

### 6.1 React Admin Panel
- Implement **Content Security Policy (CSP)** headers:
  - Restrict scripts/styles to known sources and enable SRI for CDN assets.
- Set security headers: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
- Protect against **CSRF** on state-changing requests using anti-CSRF tokens.
- Mark cookies with `Secure`, `HttpOnly`, and `SameSite=Strict`.

### 6.2 Flutter Mobile App
- Pin TLS certificates or use **certificate transparency** libraries to detect MITM.
- Avoid storing tokens in `SharedPreferences` or `Keychain` without encryption; use secure storage plugins (`flutter_secure_storage`).
- Sanitize and escape any HTML content before rendering (if using rich text).

---

## 7. Infrastructure & Deployment

### 7.1 Environment & Configuration
- Store environment variables in a secrets management solution—never in plain text in repos.
- Separate environments (development, staging, production) with distinct Supabase projects and credentials.
- Disable debug modes and verbose logs in production.

### 7.2 Supabase Project Hardening
- Regularly review Supabase Auth and RLS logs for anomalies.
- Limit network access to the Postgres database using IP allow-lists.
- Rotate API keys and service role keys; revoke unused keys immediately.

### 7.3 CI/CD Pipeline Security
- Use ephemeral, least-privileged runners.
- Scan your code and dependencies in CI with SCA tools (e.g., GitHub Dependabot, npm audit, `deno cache --reload`).
- Enforce signed commits and pull-request reviews for all changes to security-sensitive code (Edge Functions, RLS policies).

---

## 8. Dependency Management

- Maintain lockfiles (`package-lock.json`, `pubspec.lock`, `deno.json`).
- Review third-party libraries for active maintenance and CVEs.
- Remove unused dependencies to minimize the attack surface.
- Upgrade dependencies regularly; automate via Dependabot or Renovate.

---

## 9. Monitoring, Testing & Incident Response

- **Automated Testing**:
  - Unit tests for Edge Functions (Deno’s built-in test runner).
  - Integration tests for RLS policies (using Supabase CLI).
  - Widget & service tests in Flutter; component tests in React with Vitest.
- **Static Analysis**: Run ESLint, Prettier, and Deno’s linting tools in CI.
- **Runtime Monitoring**: Integrate error tracking (Sentry) and performance monitoring.
- **Incident Response**:
  - Define alerting thresholds (e.g., failed logins, spike in 5xx errors).
  - Maintain a communication plan and incident runbooks.

---

### Conclusion
By following these security guidelines—embedding defense in depth, least privilege, and secure defaults across every layer—you will build a resilient **Sistem Poin Kegiatan Mahasiswa & Absensi NFC** that protects user data, maintains integrity, and stands up to evolving threats.