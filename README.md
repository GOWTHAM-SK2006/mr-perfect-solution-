# MR. PERFECT CARE — Customer Support & Service Management Platform

Production-ready customer support, service dispatch, warranty tracking, and admin analytics platform built for **Mr. Perfect Solutions** ([mrperfectsolutions.in](https://mrperfectsolutions.in/)).

## Technology Stack
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui components, React Router, Axios, React Hook Form, Zod, Recharts, STOMP WebSockets
- **Backend:** Java 21, Spring Boot 3.5, Spring Security (JWT + HTTP-only refresh token cookies), Spring Data JPA, Hibernate, Flyway, Spring Mail, Spring WebSocket (STOMP), Apache POI (`.xlsx` exports), Springdoc OpenAPI / Swagger
- **Database:** PostgreSQL (18-table relational schema managed by Flyway migrations)
- **Storage:** Cloudinary (authenticated uploads + authorized proxy download endpoint `/api/attachments/{id}/download`)
- **Deployment:** Railway (Frontend, Backend, Railway PostgreSQL)

## Key Modules & Routes
- **Customer Portal (`/`, `/register`, `/login`, `/customer/*`)**
  - Corporate Home Page with dynamic catalogue, regional Chennai & Hyderabad office details, and FAQ
  - Registration & Email/Mobile Login + Forgot/Reset Password
  - 5-Step Complaint & Service Wizard (`MPS-YYYY-00001` Ticket ID generation, multi-file invoice/photo/video upload)
  - Real-time Complaint Tracking Timeline & Support Messages
- **Admin Portal (`/admin/login`, `/admin/*`)**
  - Secure first-admin bootstrap (`ADMIN_INITIAL_EMAIL` + `ADMIN_INITIAL_PASSWORD`) with forced password change on first login
  - Real-time KPI Dashboard & 5 Interactive Charts
  - Full Complaint Management (10-stage status workflow, required resolution details, technician dispatch, appointments, replies, internal notes)
  - Dynamic Product & Category Catalogue, Technician Management, Audited Customer Profiles, Warranty Tracking & Expiry Alerts, CSV/Excel Reports, Editable Company Settings & Audit Logs
- **Technician Portal (`/technician/login`, `/technician`)**
  - Scoped view of assigned jobs, customer site details, job acceptance, work status updates, service notes, and service photograph uploads

## Local Development Setup

### Prerequisites
- Java 21 & Maven 3.9+
- Node.js 20+ & npm
- PostgreSQL 15+

### 1. Database
Create a PostgreSQL database `mrperfectcare` (and `mrperfectcare_test` for running integration tests). Flyway runs `V1__init_schema.sql`, `V2__seed_initial_data.sql`, and `V3__complaint_contact_snapshot.sql` automatically on startup.

### 2. Backend (`http://localhost:8080`)
```bash
cd backend
mvn spring-boot:run
```
Swagger UI: `http://localhost:8080/swagger-ui.html`

### 3. Frontend (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```

### 4. Automated Tests
- Backend unit + PostgreSQL integration tests: `cd backend && mvn test`
- Frontend unit tests: `cd frontend && npm test`

## Deployment
See [RAILWAY_DEPLOYMENT.md](./RAILWAY_DEPLOYMENT.md) and [.env.example](./.env.example).

