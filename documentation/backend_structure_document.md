# Backend Structure Document

## 1. Backend Architecture

We rely on Supabase as our backend platform. Supabase provides a managed PostgreSQL database, authentication services, real-time subscriptions, file storage, and serverless Edge Functions. By leveraging Supabase, we get a fully integrated, serverless backend that scales automatically.

Key design elements:

- **Serverless-first**: No dedicated servers to manage. Supabase handles scaling, high availability, and updates.
- **Micro-service style functions**: Critical business logic lives in Edge Functions (written in TypeScript/Deno). These act like small micro-services or a Backend-for-Frontend (BFF) layer.
- **Auto-generated REST API**: Supabase’s PostgREST engine exposes tables and views as standard RESTful endpoints.
- **Event-driven updates**: Real-time subscriptions push changes (e.g., new attendance records) to clients immediately.

How this architecture supports our goals:

- **Scalability**: Supabase auto-scales the database up or down based on demand. Edge Functions run in a globally distributed environment.
- **Maintainability**: Centralized RLS (Row Level Security) policies in the database reduce custom backend code. Business logic in small Edge Functions is easy to test and deploy independently.
- **Performance**: Connection pooling, caching layers managed by Supabase, and real-time updates minimize latency and optimize data flows.

---

## 2. Database Management

We use a single PostgreSQL instance (provided by Supabase) as our data store. 

Technologies used:
- PostgreSQL (SQL relational database)
- JSONB columns for flexible metadata
- Row Level Security (RLS) for fine-grained access control
- Supabase Migrations (via CLI) to version and apply schema changes

Data handling practices:

- **Structured tables**: Core entities (Users, Classes, Events, Attendance, Points, NFC Cards) each have dedicated tables.
- **Auditing & logging**: An `audit_logs` table records critical changes.
- **File storage**: Supabase Storage buckets hold images or attachments, served via a CDN for fast global access.
- **Backups & replication**: Automated nightly backups and standby replicas provide disaster recovery.

---

## 3. Database Schema

Below is a high-level, human-readable overview. After that, you’ll find the SQL DDL for our PostgreSQL schema.

### Human-Readable Schema

• **users**: stores user profiles (name, email, roles)
• **roles**: defines system roles (student, admin, owner)
• **user_roles**: links users to roles
• **classes**: details of each class or event series
• **events**: individual sessions or meetings tied to a class
• **attendance_records**: tracks NFC tag check-ins per event
• **points_transactions**: records point awards or deductions
• **nfc_cards**: tracks assigned NFC tag IDs and statuses
• **orders**: merchandise orders made by students
• **audit_logs**: change history for critical tables

### PostgreSQL Schema (DDL)

```sql
-- Users and Roles
drop schema if exists public cascade;
create schema public;

create table roles (
  id         serial primary key,
  name       text not null unique
);

create table users (
  id          uuid primary key default uuid_generate_v4(),
  email       text not null unique,
  full_name   text,
  created_at  timestamptz not null default now()
);

create table user_roles (
  user_id uuid references users(id) on delete cascade,
  role_id integer references roles(id),
  primary key (user_id, role_id)
);

-- Classes and Events

create table classes (
  id          serial primary key,
  name        text not null,
  description text,
  created_by  uuid references users(id)
);

create table events (
  id          serial primary key,
  class_id    integer references classes(id) on delete cascade,
  starts_at   timestamptz not null,
  ends_at     timestamptz,
  location    text
);

-- Attendance

create table nfc_cards (
  id           serial primary key,
  tag_uid      text unique not null,
  status       text check (status in ('active','inactive')) not null default 'active',
  assigned_to  uuid references users(id)
);

create table attendance_records (
  id          serial primary key,
  event_id    integer references events(id) on delete cascade,
  card_uid    text not null,
  checked_in  timestamptz not null default now(),
  foreign key (card_uid) references nfc_cards(tag_uid)
);

-- Points System
type points_change as enum ('award','deduct');

create table points_transactions (
  id          serial primary key,
  user_id     uuid references users(id),
  change_type points_change not null,
  points      integer not null,
  reason      text,
  created_at  timestamptz not null default now()
);

-- Merchandise Orders and Audit Logs

create table orders (
  id           serial primary key,
  user_id      uuid references users(id),
  item         text not null,
  quantity     integer not null,
  status       text check(status in ('pending','completed','canceled')) not null default 'pending',
  ordered_at   timestamptz not null default now()
);

create table audit_logs (
  id          bigserial primary key,
  table_name  text not null,
  record_id   text not null,
  operation   text not null,
  changed_by  uuid references users(id),
  changed_at  timestamptz not null default now(),
  details     jsonb
);
```

---

## 4. API Design and Endpoints

Our API layer is mostly auto-generated by Supabase’s PostgREST engine. We also expose custom RPC (stored) functions for specialized actions.

### RESTful Endpoints (auto-generated)

- **Authentication**
  - POST `/auth/v1/signup`
  - POST `/auth/v1/token`
  - POST `/auth/v1/logout`

- **Users & Roles**
  - GET `/rest/v1/users`  — list or filter users
  - POST `/rest/v1/users` — create a user
  - GET `/rest/v1/roles`  — list available roles
  - POST `/rest/v1/user_roles` — assign roles

- **Classes & Events**
  - GET `/rest/v1/classes`
  - POST `/rest/v1/classes`
  - GET `/rest/v1/events`
  - POST `/rest/v1/events`

- **Attendance & NFC**
  - GET `/rest/v1/attendance_records`
  - POST `/rest/v1/attendance_records`
  - GET `/rest/v1/nfc_cards`
  - POST `/rest/v1/nfc_cards`

- **Points System**
  - GET `/rest/v1/points_transactions`
  - POST `/rest/v1/points_transactions`

- **Orders & Audit**
  - GET `/rest/v1/orders`
  - POST `/rest/v1/orders`
  - GET `/rest/v1/audit_logs`

### Custom RPC Functions

- `assign_nfc_card(user_id, tag_uid)`: link a card to a user
- `recalculate_user_points(user_id)`: recompute totals after adjustments
- `get_attendance_summary(start_date, end_date)`: aggregated reports for dashboards

These functions are called via POST `/rest/v1/rpc/{function_name}` with JSON payload.

---

## 5. Hosting Solutions

We host everything on Supabase’s managed cloud:

- **Database & API**: Hosted on AWS under Supabase’s managed infrastructure.
- **Edge Functions**: Deployed globally via Supabase’s Deno-based runtime.
- **Storage**: Supabase Storage buckets served via a CDN (for images and file assets).

Benefits:
- **Reliability**: Service Level Agreements (SLAs) with multi-AZ redundancy.
- **Scalability**: Automatic scaling for database, API, and functions according to traffic.
- **Cost-effectiveness**: Pay-as-you-go pricing with a free tier for early development and testing.

---

## 6. Infrastructure Components

- **Load Balancers**: Managed by Supabase to distribute API calls evenly across pods.
- **CDN**: Supabase Storage uses Fastly (or similar) to cache and serve files globally.
- **Caching**: Query result caching and connection pooling handled under the hood.
- **Backups & Replication**: Automated daily backups, point-in-time recovery, and hot standby replicas.

All components are orchestrated by Supabase, minimizing manual operations.

---

## 7. Security Measures

- **Authentication**: Supabase Auth with email/password, social logins if enabled, and secure JWT tokens.
- **Authorization**: PostgreSQL Row Level Security (RLS) ensures users only see their own data (e.g., students see only their own points).
- **Encryption**:
  - **In transit**: HTTPS/TLS for all API and storage requests.
  - **At rest**: AES-256 encryption on database storage.
- **Network Security**: Supabase runs in a private VPC with firewalls, and all communications are restricted to authenticated channels.
- **Audit logging**: The `audit_logs` table captures who changed what and when, for compliance tracing.

---

## 8. Monitoring and Maintenance

- **Monitoring**: Supabase Dashboard provides metrics on database CPU, connections, function invocations, and storage usage.
- **Logging**: Application logs (from Edge Functions) are viewable in the Supabase project console. Postgres logs surface slow queries and errors.
- **Alerts**: Configure email or Slack alerts via Supabase integrations for high error rates or resource thresholds.
- **Migrations**: Schema changes are managed via Supabase CLI migrations, with version control in Git.
- **Testing**: Edge Functions include unit tests. Supabase supports local emulation for offline development.

Regular maintenance tasks:
- Review slow queries and add indexes as needed.
- Apply minor version upgrades via Supabase’s patch updates.
- Clean up unused storage objects and old audit logs according to retention policies.

---

## 9. Conclusion and Overall Backend Summary

Our backend structure is a fully managed, serverless environment powered by Supabase. By combining a robust PostgreSQL database with auto-generated RESTful APIs, RLS security, and lightweight Edge Functions, we achieve:

- **Rapid development**: Minimal custom infrastructure setup.
- **High security**: Fine-grained access controls and encryption.
- **Scalability and reliability**: Supabase’s managed services handle load balancing, backups, and failover.
- **Maintainability**: Versioned migrations, centralized logging, and small, testable function code.

This setup aligns perfectly with the needs of a data-intensive admin portal and a student-facing mobile app, providing a single source of truth for all operations. By using everyday design patterns and managed services, the team can focus on business logic and user experience rather than server operations.