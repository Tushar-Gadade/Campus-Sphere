# CampusSphere - Implementation Phases & Roadmap

> **Reference plan spans 10 days (19 Oct → 30 Oct).** Tasks completed in codebase are checked `[x]`. Tasks requiring external cloud account signups or live deployment actions remain `[ ]` for manual execution.

---

## Roadmap Overview

```mermaid
flowchart LR
    P1["Day 1\nSetup · DB · Docker"] --> P2["Day 2\nAuth · CI Pipeline"]
    P2 --> P3["Day 3\nDeploy Early · Profiles"]
    P3 --> P4["Day 4\nListings Backend · Hardening"]
    P4 --> P5["Day 5\nMarketplace UI · Services API"]
    P5 --> P6["Day 6\nServices UI · Booking API"]
    P6 --> P7["Day 7\nBooking UI · Chat Backend"]
    P7 --> P8["Day 8\nChat UI · Notifications · Home"]
    P8 --> P9["Day 9\nReviews · Admin · Tests"]
    P9 --> P10["Day 10\nPolish · Docs · Release"]
```

---

## Day 1 — Mon 19 Oct · Setup · Database · Docker
**Goal**: Working skeleton — monorepo, client, server, DB, and Docker all running locally.

- [x] **#1** Create GitHub repo with `main` + `dev` branches; add README and Node `.gitignore`.
- [x] **#2** `client/`: scaffold via `npm create vite@latest`; install `react-router-dom`, `@tanstack/react-query`, `axios`; set up Tailwind CSS; create `src/` folders `components/`, `pages/`, `hooks/`, `api/`; verify `npm run dev` opens.
- [x] **#3** `server/`: `npm init -y`; install `express cors dotenv zod bcrypt jsonwebtoken helmet compression socket.io prisma @prisma/client`; create `src/routes/`, `src/controllers/`, `src/middleware/`; add `GET /health → {status:"ok"}`; verify in browser.
- [x] **#4** Add ESLint/Oxlint + Prettier to both `client/` and `server/`; create `.env.example` in each with all variable names (`DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`, `CLOUDINARY_*`, `VITE_API_URL`) and no real values; confirm `.env` is in `.gitignore`.
- [ ] **#5** Create free Neon PostgreSQL project; paste connection string into `server/.env` as `DATABASE_URL`; run `npx prisma db pull` to confirm connectivity. *(Requires external Neon account)*
- [x] **#6** Write `server/prisma/schema.prisma` with all models: `User`, `Profile`, `Category`, `Listing`, `ListingImage`, `Service`, `AvailabilitySlot`, `Booking`, `Chat`, `ChatParticipant`, `Message`, `Review`, `Notification`, `AdminAction`; add enums: `Role`, `BookingStatus`, `ListingStatus`, `ListingCondition`, `MessageType`; define all `@relation` fields. *(Validated with `prisma validate`)*
- [x] **#7** Write `prisma/seed.js` with 10 categories, 1 admin, 2 demo students (bcrypt-hashed passwords), sample listings & services. *(Run `npx prisma migrate dev --name init && npx prisma db seed` once `DATABASE_URL` is configured)*
- [x] **#8** Write `server/Dockerfile` (multi-stage, `node:20-alpine`, non-root, CMD `prisma migrate deploy && node src/index.js`) and `client/Dockerfile` (stage 1: Vite build; stage 2: `nginx:alpine` serving `dist/` with SPA fallback); add `.dockerignore` to both.
- [x] **#9** Create root `docker-compose.yml` with 3 services: `db` (`postgres:16` + volume + healthcheck), `api` (depends_on db healthy), `client` (port 5173→80); add run command to README. *(Run `docker compose up --build` when Docker Desktop is running)*

---

## Day 2 — Tue 20 Oct · Auth · CI Pipeline
**Goal**: Full authentication flow (backend + frontend) and a green CI pipeline.

- [x] **#10** `POST /api/auth/register` — Zod validation (email, password ≥ 8, name); bcrypt hash; create `User` + `Profile`; return JWT with `{id, role}`.
- [x] **#11** `POST /api/auth/login` — bcrypt compare, return JWT; `GET /api/auth/me` — return current user. Return 401 for bad credentials.
- [x] **#12** `verifyToken` middleware (reads Bearer token); `requireRole('ADMIN')` middleware; central error handler returning `{success, status, message, error}`.
- [x] **#13** Build `/login` and `/register` pages — forms with validation messages and loading state; on success save token and redirect.
- [x] **#14** `AuthContext` / `useAuth` hook (`user`, `login`, `logout`); store JWT in `localStorage`; Axios instance with `baseURL = VITE_API_URL` and an interceptor that adds `Authorization` header and auto-logs-out on 401.
- [x] **#15** `ProtectedRoute` and `AdminRoute` components; Navbar showing Login/Register or Profile/Logout based on auth state; all main routes wired.
- [x] **#16** `.github/workflows/ci.yml` — triggers on PR/push to `dev` and `main`; jobs: install with npm cache, lint, build client.
- [x] **#17** Extend CI: `npx prisma validate`, `npx prisma generate`, Postgres service container for tests, `docker build` for both images (no push). *(Configure GitHub branch rule on `main` in repo settings)*

---

## Day 3 — Wed 21 Oct · Deploy Early · Profiles
**Goal**: Live deployment on Render + Vercel, CD pipeline, and user profile CRUD.

- [ ] **#18** Deploy backend on Render (Docker) with env vars. *(External service setup)*
- [ ] **#19** Deploy frontend on Vercel with `VITE_API_URL`. *(External service setup)*
- [ ] **#20** Test full login journey on live site. *(After #18–#19)*
- [x] **#21** CD pipeline workflow `.github/workflows/deploy.yml` created (calls `RENDER_DEPLOY_HOOK_URL` secret after CI succeeds on `main`). *(Add Render Deploy Hook URL to GitHub Secrets)*
- [ ] **#22** Create UptimeRobot free monitor on `/health` every 5 min. *(External service setup; cold-start note documented in README)*
- [x] **#23** `GET /api/users/:id` (user + profile + rating + stats); `PUT /api/users/:id` (name, department, year, bio, skills, avatarUrl — owner-only, 403 otherwise).
- [x] **#24** Build profile page (avatar, name, department, year, bio, skill tags, reviews) + Edit Profile form with validation and toast; React Query `useMutation` + query invalidation.
- [x] **#25** Build `AvatarUpload` component: uploads directly to Cloudinary via signed upload and saves returned URL to profile.

---

## Day 4 — Thu 22 Oct · Listings Backend · Hardening
**Goal**: Full listings CRUD API, image upload signing, and security middleware.

- [x] **#26** `POST /api/listings`, `PUT /api/listings/:id`, `DELETE /api/listings/:id` — Zod validation; owner-only edit/delete.
- [x] **#27** `GET /api/listings` with query params: `q`, `category`, `price_min`, `price_max`, `sort`, `page`, `limit` — returns `{items, total, page, limit, totalPages}`.
- [x] **#28** `GET /api/listings/:id` (with images and seller info); `GET /api/categories`; increment `interestCount` on `POST /api/listings/:id/interest` and `POST /api/chats`.
- [x] **#29** `POST /api/upload/sign` — returns Cloudinary signature + timestamp (`CLOUDINARY_API_SECRET` stays server-side only).
- [x] **#30** `ImageUploader` component — multi-image (max 4), file select, preview, remove, upload progress + URL fallback; saves as `ListingImage` rows.
- [x] **#31** Add `helmet`, `compression`, CORS allow-list (`CLIENT_URL` only), `express-rate-limit` on `/api/auth` (20 req / 15 min). Error handler hides stack traces when `NODE_ENV=production`.

---

## Day 5 — Fri 23 Oct · Marketplace UI · Services API
**Goal**: Full marketplace UI with search/filter and Services CRUD API with seed data.

- [x] **#32** `ListingCard` (image, title, price, category badge, seller avatar) + responsive grid on `/marketplace` with skeleton loading; fetch with React Query.
- [x] **#33** Search box, category chips, price range, sort dropdown; filter values persisted in URL query string.
- [x] **#34** Listing detail page: image carousel, description, price, seller card (links to profile), "Contact Seller" button wired to chat.
- [x] **#35** Create / Edit listing form (`ListingFormPage.jsx`) reused for both create and edit; invalidates listings query and navigates to detail.
- [x] **#36** My Listings page (`MyListingsPage.jsx`): edit, delete (with confirm) and status badge; empty-state UI.
- [x] **#37** `POST /api/services` with `availabilitySlots` array — created in one Prisma transaction; `PUT`/`DELETE` with ownership check.
- [x] **#38** `GET /api/services` (filter by category, free/paid, sort, page); `GET /api/services/:id` with provider info and unbooked slots.
- [x] **#39** Sample services (5 services with 3 upcoming slots each) + sample marketplace listings added to `prisma/seed.js`.

---

## Day 6 — Mon 26 Oct · Services UI · Booking API
**Goal**: Services discovery UI and transactional booking system.

- [x] **#40** `ServiceCard` (provider, price / Free badge, rating, open slots) + `/services` page with category and free/paid filters.
- [x] **#41** Service detail page: description, provider card, list of open slots (date + time) with "Book Slot" button per slot.
- [x] **#42** Create/Edit Service form (`ServiceFormPage.jsx` with slot picker) + My Services page (`MyServicesPage.jsx` with edit/pause/delete).
- [x] **#43** `POST /api/bookings {serviceId, slotId, message}` — Prisma transaction: atomic slot lock (`updateMany` where `isBooked: false`), create `PENDING` booking, block self-booking, return `409` if slot already taken.
- [x] **#44** `PATCH /api/bookings/:id/status` — provider → `ACCEPTED`/`REJECTED`/`COMPLETED`; requester → `CANCELLED` (while pending). On reject/cancel, frees the slot. Wrong user → `403`.
- [x] **#45** `GET /api/bookings?role=sent|received` — returns bookings with service, slot, review, and other user info, newest first.

---

## Day 7 — Tue 27 Oct · Booking UI · Chat Backend
**Goal**: Complete booking management UI and real-time chat backend via Socket.io.

- [x] **#46** Booking request modal on service page: shows chosen slot, message box, submit; confirmation + link to Bookings page.
- [x] **#47** Bookings page with two tabs: Sent and Received (`BookingsPage.jsx`).
- [x] **#48** Color-coded `BookingStatusBadge`; provider sees Accept/Reject/Complete; requester sees Cancel; React Query invalidation after every action.
- [x] **#49** Socket.io attached to Express HTTP server; authenticated in `io.use()` via handshake JWT; CORS set to `CLIENT_URL`.
- [x] **#50** Socket events: `join_room(chatId)` (checks participant), `send_message` (Prisma save → emit `receive_message`), `typing_start`, `typing_stop`.
- [x] **#51** `POST /api/chats` (find or create between 2 users, optional `listingId`/`serviceId`), `GET /api/chats`, `GET /api/chats/:id/messages` (paginated).

---

## Day 8 — Wed 28 Oct · Chat UI · Notifications · Home
**Goal**: Working chat inbox, real-time typing, notification bell, and home discovery page.

- [x] **#52** `useSocket` hook (connect with token, auto-reconnect). Chat Inbox listing conversations with last message and timestamp; "Contact Seller" / "Message Provider" wired to `POST /api/chats`.
- [x] **#53** Chat room: message bubbles, send on Enter/submit, auto-scroll, REST history loaded on open.
- [x] **#54** Typing indicator (`X is typing...`) via typing events.
- [x] **#55** `notify(userId, type, text, link)` helper called on bookings, messages, and reviews; `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`.
- [x] **#56** Notification bell in Navbar with unread count (`refetchInterval: 30000`) + Notifications page (`NotificationsPage.jsx`).
- [x] **#57** `GET /api/discover` — returns trending listings, suggested services, newest listings, and newest services.
- [x] **#58** Home page (`HomePage.jsx`): hero section, category chips, Trending, Suggested Services, New Arrivals sections with skeleton loaders.

---

## Day 9 — Thu 29 Oct · Reviews · Admin · Tests
**Goal**: Review system, admin dashboard, and automated test suite running in CI.

- [x] **#59** `POST /api/reviews` — `COMPLETED` booking only, requester only, one review per booking; Prisma transaction saves review and recalculates provider `averageRating` & `ratingCount`; sends notification. `GET /api/reviews/:userId`.
- [x] **#60** `StarRating` component, `ReviewForm` on completed bookings, review list + average stars on profile and service cards.
- [x] **#61** Admin-only routes: `GET /api/admin/stats`, `GET /api/admin/users`, `GET /api/admin/listings`, `GET /api/admin/services`, `PATCH /api/admin/users/:id` (suspend/unsuspend), `PATCH /api/admin/listings/:id`, `PATCH /api/admin/services/:id`. Writes to `AdminAction` table; suspended users blocked from login & API access.
- [x] **#62** Admin dashboard UI (`AdminDashboardPage.jsx`): stat cards, Users/Listings/Services tables with moderation actions, guarded by `AdminRoute`.
- [x] **#63** Vitest + Supertest auth/RBAC suite (`server/tests/auth.test.js`): register, duplicate 409, login, wrong password 401, protected 401/200, admin 403/200.
- [x] **#64** Vitest + Supertest booking suite (`server/tests/booking.test.js`): slot lock, double-booking 409, self-booking block, provider-only accept 403, cancel frees slot; wired into `.github/workflows/ci.yml`.

---

## Day 10 — Fri 30 Oct · Polish · Docs · Release
**Goal**: Production-ready polish, full documentation, and public release.

- [x] **#65** Mobile-first responsive layouts, collapsible mobile Navbar drawer, horizontal scroll wrappers on admin tables, responsive modals/grids.
- [x] **#66** Loading skeletons, empty-state components, error retry states, global `ErrorBoundary`, and Sonner toast feedback on all mutations.
- [x] **#67** Comprehensive `README.md` with features, tech stack, local & Docker run instructions, env variables, CI/CD, and cold-start note.
- [x] **#68** Mermaid architecture diagram + DB ER diagram in `README.md`, plus interactive Swagger OpenAPI docs served at `/api-docs`.
- [ ] **#69** Full end-to-end journey verification on live deployed URL. *(After cloud deployment #18–#19)*
- [ ] **#70** Record demo video, add screenshots/GIF to README, merge `dev` → `main`, tag `v1.0.0`, publish GitHub Release. *(Final user release step)*
