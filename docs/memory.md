# CampusSphere - Project Memory & State Tracker

> Single source of truth for project implementation progress, architecture decisions, and remaining external setup steps.

---

## 1. Project Overview

- **Project Name**: CampusSphere
- **Repository Branch**: `dev` (merge to `main` after CI passes)
- **Current Phase**: Codebase Implementation Complete (Days 1–10 code, tests, Docker, CI/CD, and docs finished)
- **Last Updated**: 2026-12-02

---

## 2. Completed Work

### Documentation Suite (`docs/` & `README.md`)
- [PRD.md](./PRD.md) — Product requirements, personas, core features, and v1 scope.
- [Architecture.md](./Architecture.md) — Monorepo layout, tech stack, ER diagram, API reference, and security model.
- [Rules.md](./Rules.md) — Engineering standards, error envelope, and AI guardrails.
- [Phases.md](./Phases.md) — 10-day implementation checklist (Tasks #1–#70).
- [Design.md](./Design.md) — Light/dark color tokens, typography scale, and component rules.
- [README.md](../README.md) — Project overview, Mermaid architecture & ER diagrams, env reference, Docker & local setup, CI/CD, and cold-start notes.

### Backend (`server/`)
- **Core App (`src/app.js`, `src/index.js`)**: Express 5 + HTTP server + Socket.io, `helmet`, `compression`, `CLIENT_URL` CORS allow-list, rate limiting (`authLimiter`), Swagger UI at `/api-docs`, `/health`, 404 handler, and centralized error handler (`src/middleware/errorHandler.js`).
- **Database (`prisma/schema.prisma`, `prisma/seed.js`)**: All 14 Prisma models (`User`, `Profile`, `Category`, `Listing`, `ListingImage`, `Service`, `AvailabilitySlot`, `Booking`, `Chat`, `ChatParticipant`, `Message`, `Review`, `Notification`, `AdminAction`) and enums; Prisma 6 validated & generated; seed script with 10 categories, admin, 2 demo students, sample listings, and sample services.
- **Auth & Users (`controllers/authController.js`, `controllers/userController.js`, `middleware/auth.js`)**: Register, login, `/me`, JWT Bearer verification, `requireRole('ADMIN')`, suspension checks, public profile + stats, owner-only profile editing.
- **Marketplace & Uploads (`controllers/listingController.js`, `controllers/uploadController.js`, `controllers/categoryController.js`)**: Full CRUD, search/category/price/sort/pagination, `interestCount` tracking, SHA-1 Cloudinary upload signing.
- **Services & Bookings (`controllers/serviceController.js`, `controllers/bookingController.js`)**: Transactional service + slot creation, atomic conditional `updateMany` slot locking (prevents double-booking `409`), strict state transitions (`ACCEPTED`/`REJECTED`/`COMPLETED`/`CANCELLED`), automatic slot release on reject/cancel.
- **Real-time Chat, Notifications, Reviews, Discover & Admin**:
  - `src/socket/index.js` + `controllers/chatController.js`: JWT handshake auth, room participant checks, persistent messages, typing events.
  - `src/lib/notify.js` + `controllers/notificationController.js`: Automatic triggers across bookings, chat, and reviews.
  - `controllers/reviewController.js`: Verified completed-booking reviews + atomic provider `averageRating` recalculation.
  - `controllers/discoverController.js`: Trending, suggested, and newest feeds.
  - `controllers/adminController.js`: Platform stats, user suspend/unsuspend, listing/service removal, and `AdminAction` audit log.
- **Tests (`server/tests/`)**: Vitest + Supertest suites (`auth.test.js`, `booking.test.js`) with stateful in-memory DB adapter for offline runs and `USE_REAL_DB=true` mode for CI Postgres.

### Frontend (`client/`)
- **Design & Core**: Vite + React 19 + Tailwind CSS v4 with `Design.md` light/dark CSS tokens, `Plus Jakarta Sans` + `Inter` + `JetBrains Mono`, `AuthContext`, `useAuth`, `useSocket`, `useDebounce`, Axios interceptors, global `ErrorBoundary`, Sonner toasts, and route guards (`ProtectedRoute`, `AdminRoute`).
- **Pages**: `HomePage`, `LoginPage`, `RegisterPage`, `ProfilePage`, `MarketplacePage`, `ListingDetailPage`, `ListingFormPage`, `MyListingsPage`, `ServicesPage`, `ServiceDetailPage`, `ServiceFormPage`, `MyServicesPage`, `BookingsPage`, `ChatPage`, `NotificationsPage`, `AdminDashboardPage`, `NotFoundPage`.

### DevOps & CI/CD
- `client/Dockerfile`, `client/nginx.conf`, `server/Dockerfile`, `docker-compose.yml`
- `.github/workflows/ci.yml` (Client lint/build, Server lint/Prisma/Vitest with Postgres 16, Docker image builds)
- `.github/workflows/deploy.yml` (Render deploy hook trigger after CI succeeds on `main`)

---

## 3. Remaining External / Manual Steps

These steps require personal cloud accounts, local secrets, or external dashboards and cannot be automated inside the repository:

1. **Database (#5 & #7)**: Create a Neon PostgreSQL database, put `DATABASE_URL` and `JWT_SECRET` in `server/.env`, and run `npx prisma migrate dev --name init && npm run db:seed` (or run `docker compose up --build` locally with Docker Desktop).
2. **Cloudinary (#25 / #29)**: Add `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` to `server/.env` (optional: `ImageUploader` also supports direct image URLs).
3. **Cloud Hosting (#18–#22)**:
   - Connect `server/` Docker service to Render and add `RENDER_DEPLOY_HOOK_URL` to GitHub Secrets.
   - Connect `client/` to Vercel with `VITE_API_URL`.
   - Set up UptimeRobot 5-minute monitor on `/health`.
4. **Live QA & Release (#69–#70)**: Run end-to-end verification on the live URL, record demo video, merge `dev` → `main`, and tag `v1.0.0`.

---

## 4. Architecture Decision Records (ADR)

| ID | Decision | Rationale |
| :--- | :--- | :--- |
| ADR-001 | **Vite + React SPA** | Fast HMR and lightweight SPA routing with `react-router-dom`. |
| ADR-002 | **Express 5 + Socket.io** | Clean REST + WebSocket separation, independently deployable on Render via Docker. |
| ADR-003 | **Prisma 6 + PostgreSQL** | Stable LTS ORM with `schema.prisma` env URL support, migrations, and `$transaction` guarantees. |
| ADR-004 | **Oxlint + Prettier (client), ESLint + Prettier (server)** | Fast native Vite linter on frontend; standard Node ESLint on backend. |
| ADR-005 | **Dual-mode Vitest + Supertest** | Runs full Express route/middleware/controller tests offline via in-memory Prisma adapter and against real Postgres 16 in CI (`USE_REAL_DB=true`). |
| ADR-006 | **No personal/sensitive info in repo** | No machine names, local paths, or real credentials in any committed file. |
