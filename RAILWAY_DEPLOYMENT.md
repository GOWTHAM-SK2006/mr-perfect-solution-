# MR. PERFECT CARE — Railway Production Deployment Guide

Deploy **MR. PERFECT CARE** on Railway with three managed services:
1. **PostgreSQL** (Railway managed database)
2. **Backend** (Spring Boot / Java 21 service in `/backend`)
3. **Frontend** (React + Vite static Nginx service in `/frontend`)

---

## 1. Provision PostgreSQL on Railway

1. Create a new Railway Project and click **+ New → Database → Add PostgreSQL**.
2. Railway automatically provides `DATABASE_URL` (format: `postgresql://postgres:password@host:5432/railway`), `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, and `PGPASSWORD`.
3. Note: The backend includes `RailwayDatabaseEnvironmentPostProcessor`, which automatically converts Railway's `postgresql://` or `postgres://` `DATABASE_URL` (or `PG*` variables) into a Spring Boot `jdbc:postgresql://...` datasource with credentials.

---

## 2. Deploy the Backend Service (`/backend`)

1. Click **+ New → GitHub Repo** and select your repository.
2. In **Service Settings → Root Directory**, set `/backend`.
3. Railway detects `backend/Dockerfile` and `backend/railway.json` (with `/actuator/health` healthcheck).
4. Configure these **Variables**:

```env
SPRING_PROFILES_ACTIVE=prod
DATABASE_URL=${{Postgres.DATABASE_URL}}
JWT_SECRET=<generate-64-char-random-hex-or-base64-secret>
FRONTEND_URL=https://<your-frontend-domain>
COOKIE_SECURE=true
COOKIE_SAME_SITE=None

CLOUDINARY_CLOUD_NAME=<your-cloudinary-cloud-name>
CLOUDINARY_API_KEY=<your-cloudinary-api-key>
CLOUDINARY_API_SECRET=<your-cloudinary-api-secret>

MAIL_HOST=<smtp-host-e.g-smtp.gmail.com>
MAIL_PORT=587
MAIL_USERNAME=<smtp-username>
MAIL_PASSWORD=<smtp-app-password>
MAIL_FROM=support@mrperfectsolutions.in

ADMIN_INITIAL_EMAIL=<admin-email@mrperfectsolutions.in>
ADMIN_INITIAL_PASSWORD=<strong-one-time-bootstrap-password>
```

> **Security Note:** On first startup, `AdminBootstrapRunner` creates the initial `ADMIN` account with `must_change_password = true`. After signing in at `/admin/login`, the platform enforces an immediate password change before accessing any admin endpoints. After changing the password, you may remove `ADMIN_INITIAL_PASSWORD` from Railway variables.

---

## 3. Deploy the Frontend Service (`/frontend`)

1. Click **+ New → GitHub Repo** (same repository) and set **Root Directory** to `/frontend`.
2. Add the build-time & runtime variable:
   - `VITE_API_BASE_URL=https://<your-backend-service>.up.railway.app`
3. Deploy! `frontend/Dockerfile` compiles the Vite production bundle and serves it via Nginx with `try_files $uri $uri/ /index.html` SPA fallback routing.
4. Copy the generated frontend HTTPS URL and update `FRONTEND_URL` on the Backend service so CORS and WebSocket origins match exactly.

---

## 4. Custom Domain Setup

1. Once both services pass healthchecks, open **Frontend → Settings → Networking → Custom Domain** (e.g. `care.mrperfectsolutions.in`) and **Backend → Settings → Networking → Custom Domain** (e.g. `api-care.mrperfectsolutions.in`).
2. Add the CNAME records in your DNS provider and wait for Railway TLS certificates to issue.
3. Update `VITE_API_BASE_URL=https://api-care.mrperfectsolutions.in` on Frontend (triggers rebuild) and `FRONTEND_URL=https://care.mrperfectsolutions.in` on Backend.
4. If both subdomains share `mrperfectsolutions.in`, you may also set `COOKIE_SAME_SITE=Lax` with `COOKIE_SECURE=true`.

