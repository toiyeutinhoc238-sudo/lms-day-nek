# LMS (Learning Management System)

A free-access Learning Management System built with the MERN stack, featuring Google Sign-In, role-based access control (USER / ADMIN), course & lecture management, and single-service deployment on Render.

## Features

- Email/password sign-up & sign-in, plus **Google Sign-In** (Google Identity Services / OAuth 2.0)
- Role-based access control (**USER** & **ADMIN**) with an **Admin Dashboard** for promoting/demoting users and managing courses & lectures
- Automatic admin bootstrap via `ADMIN_EMAILS` environment variable
- Course catalogue with search and category filter; all signed-in users can watch lectures for free
- Single Render Web Service deployment (Express serves both `/api/v1` and the built React SPA on the same origin)

**Stack:** Node.js, Express 5, MongoDB (Mongoose 9), Google Auth Library, React 19, `@react-oauth/google`, Redux Toolkit, React Router, Vite, Tailwind CSS, DaisyUI.

## Quick start

API:

```bash
cd Server
npm install
cp .env.example .env   # set JWT_SECRET, MONGODB_URL, GOOGLE_CLIENT_ID, ADMIN_EMAILS
npm run dev            # http://localhost:5000
```

Web client (second terminal):

```bash
cd Client
npm install
npm run dev            # http://localhost:5173
```

## Configuration (`Server/.env`)

| Variable | Needed | Purpose |
| --- | --- | --- |
| `JWT_SECRET` | always | Signs session tokens. Use a long random string. |
| `MONGODB_URL` | production | MongoDB Atlas connection string (Free M0 tier supported). |
| `GOOGLE_CLIENT_ID` | Google Sign-In | Google OAuth 2.0 Web Client ID. |
| `ADMIN_EMAILS` | optional | Comma-separated emails automatically granted `ADMIN` role on sign-up/sign-in. |
| `NODE_ENV` | local work | `development` locally; `production` on Render. |
| `PORT` | optional | Default `5000` (Render sets this automatically). |
| `FRONTEND_URL` | optional | Auto-detected from `RENDER_EXTERNAL_URL` on Render single-service deploy. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | uploads | Optional Cloudinary account (free tier) for persistent image/video hosting. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `CONTACT_US_EMAIL` | email | Optional outgoing mail for password reset and contact form. |

## Render Deployment (Free Tier, Single Service)

Included `render.yaml` deploys both Client and Server in one Render Web Service:

- **Build command:** `npm --prefix Client install --include=dev && npm --prefix Client run build && npm --prefix Server install --omit=dev`
- **Start command:** `npm --prefix Server start`
- **Health check:** `/ping`

## Tests and checks

- `npm --prefix Server test` — runs API & auth/RBAC tests against an in-memory MongoDB.
- `npm --prefix Client run lint` and `npm --prefix Client run build`
