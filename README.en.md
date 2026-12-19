# ☁ CloudOps Manager

🌐 [Français](README.md) | **English**

Mini cloud operations console (CIM 2026-2027 Mini Project): centralized management of projects, teams, environments, servers, and applications, with simulated CPU/RAM monitoring, threshold-based alerts, and a global dashboard.

| Layer | Technology |
|---|---|
| Frontend | Next.js 15 (App Router), TypeScript, Recharts (charts) |
| Backend | NestJS 11, TypeScript, REST API, `@nestjs/schedule` (simulation job) |
| Database | PostgreSQL 16 + TypeORM |
| Security | JWT, global guards (`AuthGuard` + `RolesGuard`), Admin / DevOps / Viewer roles |
| Infrastructure | Multi-stage Dockerfiles, Docker Compose, persistent PostgreSQL volume |

---

## 1. Project Structure

```
cloudops-manager/
├── docker-compose.yml        # db + backend + frontend
├── .env.example              # environment variable template (copy to .env)
├── README.md                 # documentation (FR)
├── README.en.md              # documentation (EN)
│
├── backend/                  # NestJS API (port 3001, /api prefix)
│   ├── Dockerfile
│   └── src/
│       ├── main.ts           # API bootstrap
│       ├── app.module.ts     # DB connection + global guards + feature modules
│       ├── seed.service.ts   # seeds admin account + demo data on startup
│       ├── entities/         # all 9 class-diagram entities + Role enum
│       ├── auth/             # login, register, profile, JWT, guards, @Roles, @Public
│       ├── users/            # user and role management (Admin)
│       ├── teams/            # teams and members
│       ├── projects/         # projects + environments (dev, staging, prod)
│       ├── servers/          # VPS/VM inventory records
│       ├── applications/     # applications deployed on servers
│       ├── monitoring/       # scheduled metrics simulator + history/availability
│       ├── alerts/           # thresholds (AlertRule) + alerts (Alert)
│       └── dashboard/        # global KPIs and chart data
│
└── frontend/                 # Next.js (port 3000)
    ├── Dockerfile
    ├── next.config.mjs       # /api/* proxy rewrite to backend
    ├── lib/api.ts            # fetch wrapper + JWT token + session helpers
    ├── components/Shell.tsx  # sidebar navigation, auth/role guards, badges
    └── app/
        ├── login/  register/ # authentication
        ├── page.tsx          # dashboard
        ├── projects/         # list + detail (/projects/[id]) with environments CRUD
        ├── teams/            # teams
        ├── servers/          # list + monitoring (/servers/[id])
        ├── applications/
        ├── alerts/
        ├── users/            # Admin only
        └── profile/
```

Each backend module follows the same layout: `xxx.module.ts` (module declaration), `xxx.controller.ts` (HTTP routes), and `xxx.service.ts` (business logic + validation + TypeORM).

---

## 2. Running with Docker (Recommended)

Prerequisites: Docker and Docker Compose.

```bash
cp .env.example .env          # optional: sensible defaults exist
docker compose up -d --build
```

- Web App: http://localhost:3000
- REST API: http://localhost:3001/api

Stop services: `docker compose down` (database data persists in the `db_data` volume).  
Full reset: `docker compose down -v`.

### Default Accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@cloudops.local` | `admin123` (configurable in `.env`) |
| DevOps (demo) | `devops@cloudops.local` | `password123` |
| Viewer (demo) | `viewer@cloudops.local` | `password123` |

The DevOps and Viewer accounts—along with a demo project, 3 servers, 3 applications, and 2 alert rules—are automatically seeded when the database is empty (`SEED_DEMO=true`).

---

## 3. Deploying on a VM / VPS

```bash
# 1. Install Docker (Ubuntu)
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER   # then log out and back in

# 2. Clone the repository
git clone <github-url> cloudops-manager && cd cloudops-manager

# 3. Configure and start
cp .env.example .env
openssl rand -hex 32            # generate a random key for JWT_SECRET
# (or with Node.js: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
nano .env                       # paste JWT_SECRET and update ADMIN_PASSWORD, DB_PASSWORD
docker compose up -d --build

# 4. Open port 3000 in the VM / cloud firewall
sudo ufw allow 3000
```

The application is then reachable at `http://<VM_IP>:3000`.  
The browser only talks to the frontend (port 3000): Next.js proxies `/api/*` requests to the backend container over the internal Docker network, so no public backend URL needs to be configured.

---

## 4. Local Development (Without Docker)

```bash
# PostgreSQL only via Docker
docker compose up -d db

# Backend
cd backend && npm install && npm run start:dev      # http://localhost:3001/api

# Frontend (second terminal)
cd frontend && npm install && npm run dev           # http://localhost:3000
```

---

## 5. Role-Based Permissions

| Action | Admin | DevOps | Viewer |
|---|:-:|:-:|:-:|
| Sign in, manage own profile | ✅ | ✅ | ✅ |
| View dashboard, monitoring, projects, servers, applications, alerts | ✅ | ✅ | ✅ |
| Manage servers (CRUD) | ✅ | ✅ | ❌ |
| Manage applications (CRUD) | ✅ | ✅ | ❌ |
| Manage alert thresholds (CRUD) | ✅ | ✅ | ❌ |
| Acknowledge / resolve alerts | ✅ | ✅ | ❌ |
| Manage projects, teams, environments (CRUD) | ✅ | ❌ | ❌ |
| Manage users and roles | ✅ | ❌ | ❌ |

Permissions are enforced **server-side** via `@Roles(...)`, `RolesGuard`, and live DB role checks in `AuthGuard`; the frontend hides unauthorized actions and guards admin routes cleanly.

---

## 6. Main API Endpoints

All endpoints are prefixed with `/api` and require `Authorization: Bearer <token>`, except `/auth/register` and `/auth/login`.

| Methods | Route | Role |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | public |
| GET / PATCH | `/auth/me` | authenticated |
| GET POST PATCH DELETE | `/users` | Admin |
| GET / POST PATCH DELETE | `/teams` | all / Admin |
| GET / POST PATCH DELETE | `/projects?search=&teamId=&envType=` | all / Admin |
| GET / POST PATCH DELETE | `/environments` | all / Admin |
| GET / POST PATCH DELETE | `/servers?search=&status=&provider=&projectId=` | all / Admin, DevOps |
| GET / POST PATCH DELETE | `/applications?search=&serverId=&status=&envType=` | all / Admin, DevOps |
| GET | `/monitoring/servers/:id?limit=30` | all |
| GET / POST PATCH DELETE | `/alerts/rules?serverId=` | all / Admin, DevOps |
| GET | `/alerts?status=&severity=&serverId=` | all |
| PATCH | `/alerts/:id/acknowledge`, `/alerts/:id/resolve` | Admin, DevOps |
| GET | `/dashboard?projectId=&status=&provider=` | all |

---

## 7. How Monitoring & Alerting Work

1. `MonitoringService.generateMetrics()` runs as a NestJS `@Interval` job every `METRICS_INTERVAL_MS` ms (10s by default), plus a one-shot initial run right after startup when no metrics exist yet.
2. For each server, it stores a `Metric` record with random CPU/RAM percentages and `isUp` (`running` servers have 95% simulated uptime; `stopped` or `maintenance` servers are always DOWN).
3. `AlertsService.checkMetric()` evaluates the measurement against every `AlertRule` for that server (e.g., `CPU > 90%`). When a threshold is exceeded and no open alert (`ACTIVE` or `ACKNOWLEDGED`) already exists for that rule, a new `ACTIVE` `Alert` is created with the rule's severity.
4. Admins and DevOps users can acknowledge (`ACKNOWLEDGED`) and resolve (`RESOLVED`, recording `resolvedAt`) alerts. All incidents remain stored in history.
5. Server availability is calculated as the percentage of `isUp` readings over the last 30 metrics.

---

## 8. ✅ Requirements Checklist

### Tech Stack

| Required | Implemented | Location |
|---|:-:|---|
| Next.js + TypeScript + App Router frontend | ✅ | `frontend/app/` |
| NestJS + TypeScript + REST API backend | ✅ | `backend/src/` |
| PostgreSQL (or MySQL) + TypeORM | ✅ PostgreSQL 16 | `app.module.ts`, `entities/` |
| JWT, Guards, Role-Based Access Control | ✅ | `auth/auth.guard.ts`, `auth/roles.guard.ts`, `auth/decorators.ts` |
| Docker + Docker Compose + VM/VPS/Cloud | ✅ | `Dockerfile` x2, `docker-compose.yml`, section 3 |

### Functional Modules

| Module | Requirement | Status | Details / Files |
|---|---|:-:|---|
| **Authentication** | Login | ✅ | `POST /auth/login`, `/login` page |
| | Self-registration or admin creation | ✅ | `POST /auth/register` (Viewer role) + auto-seeded admin (`seed.service.ts`) + admin user creation (`/users`) |
| | JWT | ✅ | `@nestjs/jwt`, 1-day expiration, stored in `localStorage` |
| | Admin / DevOps / Viewer roles | ✅ | `enum Role`, `@Roles()` + global `RolesGuard` & live DB check in `AuthGuard` |
| | User profiles | ✅ | `GET/PATCH /auth/me`, `/profile` page (name, password, teams) |
| **Projects** | Projects CRUD | ✅ | `projects/`, `/projects` and `/projects/[id]` pages |
| | Teams | ✅ | `teams/`, `/teams` page (many-to-many members) |
| | Assignments | ✅ | team assigned to project, users assigned to team, servers assigned to project |
| | Environments | ✅ | `Environment` (`dev` / `staging` / `prod`): create, edit, delete on `/projects/[id]` |
| | Filters | ✅ | filter by name, team, and environment type |
| **Servers** | VPS/VM CRUD | ✅ | `servers/`, `/servers` page (create, edit, delete) |
| | Provider, region, CPU, RAM, storage, IP, status | ✅ | all fields in `Server` entity |
| | Filters | ✅ (bonus) | search, status, provider, project |
| **Monitoring** | CPU/RAM measurements | ✅ | `Metric` entity, `@Interval` simulator (random values as permitted by spec) |
| | History | ✅ | `GET /monitoring/servers/:id` (last 30 measurements) |
| | Availability | ✅ | `isUp` + computed availability % |
| | Charts | ✅ | Recharts CPU/RAM line chart on `/servers/[id]` |
| | Periodic refresh | ✅ | generated every 10s, chart refreshed every 5s |
| **Applications** | Applications linked to servers | ✅ | `Server` 1-* `Application`, `/applications` page (environments scoped to server's project) |
| | Version, environment, status | ✅ | + filters by server, status, environment type |
| **Alerts** | Configurable thresholds | ✅ | `AlertRule` (CPU or RAM, threshold, severity): create, edit, delete on `/servers/[id]` |
| | Automatic alert creation | ✅ | triggered on threshold breach (`checkMetric`) |
| | Severity | ✅ | `LOW` / `MEDIUM` / `HIGH` / `CRITICAL` |
| | Incident history | ✅ | `/alerts` page with server, status, and severity filters |
| | Acknowledge / resolve | ✅ | `ACTIVE` → `ACKNOWLEDGED` → `RESOLVED` (+ `resolvedAt`) |
| **Dashboard** | Global overview | ✅ | home page `/` |
| | Counters | ✅ | projects, servers, running servers, applications, active alerts |
| | Indicators | ✅ | latest CPU/RAM per server, recent alerts |
| | Charts | ✅ | CPU/RAM bar chart + separate pie charts (servers by status & open alerts by severity) |
| | Filters | ✅ | project, server status, and provider filters |
| **Deployment** | Dockerfiles | ✅ | `backend/Dockerfile`, `frontend/Dockerfile` (multi-stage) |
| | Docker Compose | ✅ | `docker-compose.yml` (`db`, `backend`, `frontend`) |
| | Environment variables | ✅ | `.env.example` |
| | Persistent database | ✅ | `db_data` volume |
| | VM/VPS deployment | ✅ | step-by-step VM/VPS guide in section 3 |

### Use Case Diagram

| Use Case | Actor | Status |
|---|---|:-:|
| Authenticate, manage own profile | All | ✅ |
| View dashboard, monitoring, projects / servers / applications, alert history | Viewer & above | ✅ |
| Manage servers, applications, alert thresholds | DevOps & Admin | ✅ |
| Acknowledge / resolve alerts | DevOps & Admin | ✅ |
| Manage users and roles | Admin | ✅ |
| Manage projects, teams, and environments | Admin | ✅ |
| Record metrics | Monitoring simulator (`«system»`) | ✅ `@Interval` job |
| Trigger alert (`«extend»`, threshold exceeded) | Monitoring simulator (`«system»`) | ✅ `checkMetric` |

### Class Diagram

| Class | Status | Relations |
|---|:-:|---|
| `User` (`id`, `email`, `password`, `fullName`, `role`) | ✅ | `* - *` `Team` (`members`) |
| `Role` (`ADMIN`, `DEVOPS`, `VIEWER`) | ✅ | enum |
| `Team` (`id`, `name`) | ✅ | `1 - *` `Project` (`manages`) |
| `Project` (`id`, `name`, `description`, `createdAt`) | ✅ | composition `1 - *` `Environment`, `1 - *` `Server` |
| `Environment` (`id`, `name`, `type`) | ✅ | `1 - *` `Application` |
| `Server` (`id`, `name`, `provider`, `region`, `cpu`, `ram`, `storage`, `ip`, `status`) | ✅ | `1 - *` `Application` (`hosts`), composition `1 - *` `Metric`, `1 - *` `AlertRule` |
| `Application` (`id`, `name`, `version`, `status`) | ✅ | |
| `Metric` (`id`, `cpuUsage`, `ramUsage`, `isUp`, `timestamp`) | ✅ | |
| `AlertRule` (`id`, `metricType`, `threshold`, `severity`) | ✅ | `1 - *` `Alert` (`triggers`) |
| `Alert` (`id`, `message`, `severity`, `status`, `createdAt`) | ✅ | + `resolvedAt` for incident history |

### Deliverables

| Deliverable | Status |
|---|:-:|
| GitHub repository link | ⬜ Push this repository to GitHub |
| Deployed or VM-demonstrable app | ⬜ Follow section 3 on your VM/VPS |
| Docker files | ✅ |
| Installation README | ✅ `README.md` (FR) & `README.en.md` (EN) |

---

## 9. Architectural Notes (For Project Defense)

- `synchronize: true` in TypeORM automatically creates/updates tables from entities (no migrations needed for a mini-project).
- Lightweight service-level validation (`BadRequestException`) with zero extra dependencies validates required fields, email formats, password lengths, numeric ranges, and enum values before writing to PostgreSQL.
- `AuthGuard` reloads the user's current role from PostgreSQL on every authenticated request, so role updates and account deletions take effect immediately.
- Monitoring metrics are randomly simulated (as permitted by the specification), with an initial batch generated on startup and no automatic purge job.
