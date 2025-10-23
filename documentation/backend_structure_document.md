# Backend Structure Document

## 1. Backend Architecture

This system uses a modern, service-driven approach centered on Supabase as a Backend-as-a-Service (BaaS). Core design patterns and frameworks:

- **BaaS Core**: Supabase provides PostgreSQL database, authentication, storage, real-time updates, and edge functions.  
- **Edge Functions**: Written in Deno with TypeScript, these serverless functions handle custom business logic (attendance recording, points calculation, merchandise redemption).  
- **Client-Server Interaction**: The mobile app (Flutter) and admin web app (React) communicate via RESTful endpoints exposed by Supabase edge functions or direct database APIs.  
- **State Management Patterns**: On web, TanStack Query (React Query) for data fetching and caching; in Flutter, Riverpod or Provider to mirror the same cache-and-refetch approach.  

How it supports:
- **Scalability**: Supabase scales database and edge functions automatically. Realtime channels handle high-volume attendance events.  
- **Maintainability**: Clear separation—edge functions for business logic, database for storage, clients for UI. Environment variables keep configuration tidy.  
- **Performance**: Postgres indexing, Supabase’s built-in CDN for storage, and caching layers via TanStack Query / client-side state reduce server load.

## 2. Database Management

- **Database Type**: Relational (SQL) using PostgreSQL.  
- **Hosting**: Managed by Supabase. Daily backups, automatic updates, and high availability zones.  
- **Data Access**: Clients use Supabase client libraries or edge functions. Row-Level Security (RLS) policies enforce access per user role.  
- **Data Practices**:  
  - Schema-driven validation with Zod in edge functions to ensure well-formed inputs.  
  - Audit logs via transaction history tables.  
  - Daily vacuum and analyze tasks (managed by Supabase).  
  - Environment variables store secrets (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_KEY`).

## 3. Database Schema

### Human-Readable Overview

- **users**: Stores student, admin, or owner records (ID, email, name, role).  
- **roles**: Defines available roles (student, admin, owner).  
- **user_roles**: Maps users to roles for flexible role assignment.  
- **events**: Represents classes or activities with NFC check-in (event name, time, location).  
- **attendance**: Records each NFC check-in (user, event, timestamp). Deduplication logic prevents double check-ins.  
- **points_transactions**: Tracks all point changes (attendance, manual adjustments, redemptions) with timestamp and reason.  
- **merchandise**: Catalog of redeemable items (name, cost in points, stock).  
- **redemption_history**: Logs each redemption (user, item, timestamp, status).  

### SQL Schema Definition
```sql
-- Roles table
type role_key as varchar;
CREATE TABLE roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL
);

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- User roles mapping
CREATE TABLE user_roles (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role_id INT REFERENCES roles(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, role_id)
);

-- Events table
CREATE TABLE events (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  start_time TIMESTAMP WITH TIME ZONE NOT NULL,
  end_time TIMESTAMP WITH TIME ZONE NOT NULL,
  location TEXT
);

-- Attendance table
CREATE TABLE attendance (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  event_id INT REFERENCES events(id),
  checked_in_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE (user_id, event_id)  -- prevents duplicate check-ins per event
);

-- Points transactions
CREATE TABLE points_transactions (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  change_amount INT NOT NULL,
  transaction_type TEXT NOT NULL,  -- e.g. 'attendance', 'manual', 'redemption'
  related_id INT,                  -- e.g. attendance.id or redemption_history.id
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Merchandise table
CREATE TABLE merchandise (
  id SERIAL PRIMARY KEY,
  item_name TEXT NOT NULL,
  cost_points INT NOT NULL,
  stock INT NOT NULL,
  image_url TEXT
);

-- Redemption history
CREATE TABLE redemption_history (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  merchandise_id INT REFERENCES merchandise(id),
  redeemed_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  status TEXT NOT NULL  -- e.g. 'pending', 'completed', 'canceled'
);
```

## 4. API Design and Endpoints

We use RESTful endpoints exposed via Supabase Edge Functions. Key endpoints:

- **POST /record-attendance**  
  Validates NFC UID, checks enrollment, writes to attendance table, publishes realtime update.  
- **POST /calculate-points**  
  Batch processes recent attendance records, updates points_transactions and user streaks.  
- **POST /redeem-merchandise**  
  Validates user balance and stock, creates redemption_history entry, decrements stock, logs points_transactions.  
- **GET /user-points**  
  Returns current point balance and transaction history for authenticated user.  
- **GET /leaderboard**  
  Returns sorted list of top users by points.  
- **GET /events**  
  Lists upcoming and past events for mobile or admin views.  
- **CRUD Endpoints for Admin/Owner**  
  - Manage events, merchandise, user roles, and view system reports.

Authentication: JWT tokens managed by Supabase Auth. Each request must include bearer token. RLS policies enforce row-level data filtering.

## 5. Hosting Solutions

- **Supabase Managed Service**  
  - PostgreSQL database with automatic backups and scaling.  
  - Edge functions run on Supabase’s serverless infrastructure, automatically scaled.  
- **Benefits**  
  - **Reliability**: SLA-backed uptime, high availability.  
  - **Scalability**: Auto-scaling database and functions.  
  - **Cost-Effectiveness**: Pay-as-you-go with generous free tier for development and testing.

## 6. Infrastructure Components

- **Load Balancers**: Handled by Supabase’s edge network to distribute requests to edge functions.  
- **Caching**: Client-side caching via TanStack Query in React and local caching providers in Flutter (Riverpod), reducing server calls.  
- **CDN**: Supabase Storage serves images and files via CDN, ensuring fast global delivery.  
- **Realtime Engine**: Supabase Realtime uses WebSockets to push database changes instantly to clients.  
- **Environment Management**: `.env` files store secrets for local and production environments. CI/CD pipelines inject variables securely.

## 7. Security Measures

- **Authentication & Authorization**  
  - Supabase Auth handles sign-up, login, password resets.  
  - JWT tokens for session management.  
  - Role-Based Access Control via `user_roles` and custom JWT claims.  
  - Row-Level Security (RLS) policies on every table limit operations by user role and ownership.  
- **Data Encryption**  
  - In transit: HTTPS/TLS for all client-server communication.  
  - At rest: Supabase-encrypted database and storage.  
- **Input Validation**  
  - Zod schemas in edge functions ensure strict type and format checks.  
- **Audit Logging**  
  - All state-changing operations recorded in transaction tables for traceability.

## 8. Monitoring and Maintenance

- **Logs & Metrics**  
  - Supabase dashboard provides query performance, function invocation logs, database metrics.  
  - Edge function logs include debug and error output.  
- **External Monitoring**  
  - Optionally integrate Sentry for error tracking in edge functions.  
  - Use Grafana/Prometheus with database exporters for detailed metrics.  
- **Maintenance Strategies**  
  - Regular database vacuum/analyze tasks (automated by Supabase).  
  - Version-controlled edge function deployments via GitHub Actions.  
  - Periodic security audits of RLS policies and role assignments.  
  - Scheduled dependency updates and CI tests for edge functions.

## 9. Conclusion and Overall Backend Summary

This backend structure leverages Supabase’s fully managed services to deliver a scalable, maintainable, and performant system for NFC attendance and points management. Key highlights:

- **Unified BaaS**: One platform for database, auth, storage, realtime, and functions.  
- **Clear Separation**: Edge functions host business logic; database stores all structured data; clients handle UI and caching.  
- **Strong Security**: JWT, RLS, Zod validation, and encrypted data channels.  
- **Real-Time Experience**: Instant updates via WebSockets for both mobile and web dashboards.  
- **Developer Efficiency**: TypeScript consistency, schema-driven patterns, and automated CI/CD.

Overall, this backend design aligns perfectly with the project goals of a robust NFC attendance system and flexible points engine, while providing easy-to-use admin and owner interfaces through web dashboards. Supabase’s integrated tooling ensures developers can focus on features, not infrastructure.