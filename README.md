# CampusSphere

> A full-stack campus peer marketplace, services booking board, and real-time chat platform built for university students.

---

## Features

- **Authentication & RBAC**: Email/password registration and login with `bcrypt` hashing, stateless JWT Bearer tokens, `STUDENT` and `ADMIN` roles, and suspension enforcement.
- **Student Profiles**: Academic department, graduation year, bio, skill tags, Cloudinary avatar upload, and live aggregated star ratings.
- **Campus Marketplace**: Post second-hand textbooks, electronics, and lab gear with up to 4 images, search, category chips, price range, sorting (synced to URL query string), and seller management.
- **Campus Services & Transactional Bookings**: Offer free or paid peer sessions with individual date/time availability slots. Atomic Prisma `$transaction` slot locking prevents double-booking (`409 Conflict`) and frees slots automatically on reject/cancel.
- **Real-Time Chat (Socket.io)**: 1-on-1 conversations initiated from listings, services, or profiles, featuring JWT handshake auth, persistent message history, and live typing indicators.
- **Notifications & Discovery**: In-app notification bell (polling every 30 s) and a Discover Home feed highlighting trending listings, suggested services, and new arrivals.
- **Reviews & Admin Moderation**: Verified 1–5 star reviews on `COMPLETED` bookings (recalculating provider average ratings atomically), plus an Admin Dashboard with platform stats, user suspend/unsuspend, content removal, and `AdminAction` audit logs.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend (`client/`)** | React 19, Vite, Tailwind CSS v4, React Router, TanStack React Query, Axios, Socket.io Client, Lucide Icons, Sonner |
| **Backend (`server/`)** | Node.js 20, Express 5, Socket.io, Zod, bcrypt, JSON Web Tokens, Helmet, Compression, Express Rate Limit, Swagger UI |
| **Database & ORM** | PostgreSQL (Neon / Docker Postgres 16), Prisma ORM 6 |
| **Media Storage** | Cloudinary (signed browser-to-Cloudinary uploads) |
| **Testing & CI/CD** | Vitest, Supertest, ESLint, Oxlint, Prettier, Docker, Docker Compose, GitHub Actions |

---

## System Architecture

```mermaid
flowchart TD
    Browser["Browser (Vite + React SPA)"] -->|"HTTPS REST"| Vercel["Vercel CDN (client/)"]
    Vercel -->|"API Calls via VITE_API_URL"| Render["Render Web Service (server/)"]
    Render -->|"Prisma ORM"| Neon[("Neon PostgreSQL")]
    Render -->|"Signed Upload"| Cloudinary["Cloudinary Image Storage"]
    Browser <-->|"WebSocket / Socket.io"| Render
    UptimeRobot["UptimeRobot /health Ping"] -->|"every 5 min"| Render
```

---

## Database Schema (ER Diagram)

```mermaid
erDiagram
    User ||--o| Profile : has
    User ||--o{ Listing : sells
    User ||--o{ Service : offers
    User ||--o{ Booking : requests
    User ||--o{ Review : writes
    User ||--o{ Notification : receives
    User ||--o{ Message : sends
    Listing ||--o{ ListingImage : contains
    Listing }o--|| Category : belongs_to
    Service ||--o{ AvailabilitySlot : has
    Service }o--|| Category : belongs_to
    Booking }o--|| Service : for
    Booking }o--|| AvailabilitySlot : occupies
    Booking ||--o| Review : has
    Chat ||--o{ ChatParticipant : has
    Chat ||--o{ Message : contains
    User ||--o{ ChatParticipant : joins
    User ||--o{ AdminAction : performs
```

---

## API Endpoints

Interactive OpenAPI documentation is served by Swagger UI at **`/api-docs`** when the server is running.

| Group | Endpoints |
| :--- | :--- |
| **System** | `GET /health`, `GET /api-docs` |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| **Users** | `GET /api/users/:id`, `PUT /api/users/:id` |
| **Categories & Discover** | `GET /api/categories`, `GET /api/discover` |
| **Upload** | `POST /api/upload/sign` |
| **Listings** | `GET /api/listings`, `GET /api/listings/:id`, `POST /api/listings`, `PUT /api/listings/:id`, `DELETE /api/listings/:id`, `POST /api/listings/:id/interest` |
| **Services** | `GET /api/services`, `GET /api/services/:id`, `POST /api/services`, `PUT /api/services/:id`, `DELETE /api/services/:id` |
| **Bookings** | `GET /api/bookings?role=sent\|received`, `POST /api/bookings`, `PATCH /api/bookings/:id/status` |
| **Chat** | `POST /api/chats`, `GET /api/chats`, `GET /api/chats/:id/messages` |
| **Notifications** | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all` |
| **Reviews** | `POST /api/reviews`, `GET /api/reviews/:userId` |
| **Admin** | `GET /api/admin/stats`, `GET /api/admin/users`, `GET /api/admin/listings`, `GET /api/admin/services`, `PATCH /api/admin/users/:id`, `PATCH /api/admin/listings/:id`, `PATCH /api/admin/services/:id` |

---

## Environment Variables

### Server (`server/.env`)

See [`server/.env.example`](server/.env.example):

| Variable | Description |
| :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string (Neon or local Postgres) |
| `JWT_SECRET` | Random secret key for signing JWT tokens |
| `CLIENT_URL` | Allowed CORS origin(s), e.g. `http://localhost:5173` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name (optional for local dev) |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret (server-only) |
| `PORT` | Express server port (default `3001`) |
| `NODE_ENV` | `development`, `test`, or `production` |

### Client (`client/.env`)

See [`client/.env.example`](client/.env.example):

| Variable | Description |
| :--- | :--- |
| `VITE_API_URL` | Express API base URL, e.g. `http://localhost:3001/api` |

---

## Running Locally

### Option 1: Docker Compose (Recommended)

```bash
docker compose up --build
```

- **Frontend SPA**: `http://localhost:5173`
- **Backend API**: `http://localhost:3001`
- **Health Check**: `http://localhost:3001/health`
- **Swagger Docs**: `http://localhost:3001/api-docs`

### Option 2: Manual Local Development

1. **Backend (`server/`)**:
   ```bash
   cd server
   cp .env.example .env
   # Add your PostgreSQL DATABASE_URL and JWT_SECRET to server/.env
   npm install
   npx prisma migrate dev --name init
   npm run db:seed
   npm run dev
   ```
2. **Frontend (`client/`)**:
   ```bash
   cd client
   cp .env.example .env
   npm install
   npm run dev
   ```

### Running Tests & Linting

```bash
# Server lint & tests
cd server
npm run lint
npm test

# Client lint & production build
cd client
npm run lint
npm run build
```

---

## CI/CD & Deployment Notes

- **CI (`.github/workflows/ci.yml`)**: Runs on every push and PR to `dev` and `main`. Lints and builds the React client, validates the Prisma schema, spins up a PostgreSQL 16 service container to push schema & run Vitest/Supertest suites, and builds both Docker images.
- **CD (`.github/workflows/deploy.yml`)**: Automatically triggers the `RENDER_DEPLOY_HOOK_URL` secret after CI succeeds on `main`. Vercel auto-deploys `client/` from `main`.
- **Free-Tier Cold Start**: On Render's free plan, the backend sleeps after inactivity. The first request after an idle period may take **30–60 seconds** to wake up (mitigated via a 5-minute UptimeRobot monitor on `/health`).
