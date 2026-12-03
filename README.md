# Motobond Industries — Inventory Management System

A full-stack MERN (MongoDB, Express.js, React, Node.js) web application for managing roll-level automotive adhesive tape inventory, slitting/cutting operations, vendor procurement, and executive analytics for **Motobond Industries**.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Key Features](#3-key-features)
4. [Technology Stack](#4-technology-stack)
5. [System Architecture](#5-system-architecture)
6. [Project Folder Structure](#6-project-folder-structure)
7. [Prerequisites](#7-prerequisites)
8. [Installation Instructions](#8-installation-instructions)
9. [Environment Configuration](#9-environment-configuration)
10. [Frontend Execution Instructions](#10-frontend-execution-instructions)
11. [Backend Execution Instructions](#11-backend-execution-instructions)
12. [Database Configuration](#12-database-configuration)
13. [API Integration Overview](#13-api-integration-overview)
14. [Deployment Information](#14-deployment-information)
15. [Known Limitations & Notes](#15-known-limitations--notes)

---

## 1. Project Overview

The **Motobond Industries Inventory Management System** combines a public product showcase with two operational portals:

- **Public Catalogue & Landing Page (`/` & `/products/:id`):** Presents Motobond's automotive adhesive tape families, capabilities, partner mills, and enquiry form.
- **Employee Workspace (`#/employee`):** Built for shop-floor and stores operators to browse live roll inventory, receive incoming deliveries (generating individual Roll IDs), perform partial or full tape cuts with real-time remaining-length validation, report damaged rolls, and inspect/export stock history.
- **Admin Control Centre (`#/admin`):** Built for operations administrators to monitor KPIs, stock movement trends, low-stock alerts, products, vendors, purchases, financial/consumption reports, and organisation settings.

---

## 2. Problem Statement

Automotive tape converting and distribution requires tracking **individual physical rolls** rather than only aggregate SKU counts. A single 100 m master roll may be partially cut across multiple jobs (for example, 35 m followed by 20 m, leaving 45 m usable on that exact roll) or damaged in handling. Without roll-level traceability and atomic concurrency controls, plants face:

- Inaccurate remaining-length records and negative stock from simultaneous cuts.
- Difficulty tracing a roll back to its supplying vendor, invoice, and unit purchase price.
- Delayed visibility into low-stock SKUs and damaged inventory write-offs.

---

## 3. Key Features

- **Individual Roll Tracking:** Every received roll is stored as its own MongoDB document (`Roll`) with a unique `rollId` (e.g., `RL-YYMM-00001`), `originalLength`, `consumedLength`, `remainingLength`, `unitPrice`, and `status` (`available`, `depleted`, `damaged`).
- **Atomic Tape Cutting:** Validates positive cut lengths up to remaining roll length inside a MongoDB ACID transaction using conditional updates to prevent negative stock under concurrent requests.
- **Stock Receiving & Purchases:** Creates a `Purchase` record, `N` individual `Roll` documents, and `N` `receipt` `Transaction` records atomically.
- **Damage & Adjustment Workflows:** Quarantines damaged rolls out of usable inventory and supports validated stock adjustments with full transaction logging.
- **Analytics & CSV Exports:** Live inventory valuation (based on per-roll receipt `unitPrice`), monthly/weekly trends, low-stock alerts, and downloadable CSV exports for transactions and purchases.
- **Demo-Friendly Access:** Employee and Admin portals are directly accessible without a login wall for academic evaluation.

---

## 4. Technology Stack

### Frontend
- **React 19** (`react`, `react-dom`)
- **TypeScript 5.7**
- **Vite 8** (`@vitejs/plugin-react`)
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Lucide React** (`lucide-react`)

### Backend
- **Node.js** (`>= 20.0.0`, tested on Node `v24.14.1`)
- **Express.js 4** (`express`)
- **TypeScript 5.7** (`tsx` for dev, `tsc` for production build)
- **Mongoose 8** (`mongoose`) with **MongoDB Atlas**
- **Validation & Security:** `zod`, `cors`, `helmet`, `morgan`, `dotenv`
- **Testing:** `vitest`, `supertest`, `mongodb-memory-server`

---

## 5. System Architecture

```text
+-----------------------------------+        HTTPS / JSON (VITE_API_URL)        +-----------------------------------+
|      React + Vite Frontend        | ----------------------------------------> |    Express + TypeScript API       |
|  (Vercel / localhost:8443)        |                                           |    (Render / localhost:5000)      |
|                                   | <---------------------------------------- |                                   |
|  - Landing & Category Catalogue   |        REST Responses & CSV Exports       |  - Zod Request Validation         |
|  - Employee Workspace (#/employee)|                                           |  - Inventory Service (ACID Tx)    |
|  - Admin Portal (#/admin)         |                                           |  - Centralized Error Handler      |
+-----------------------------------+                                           +-----------------+-----------------+
                                                                                                  |
                                                                                                  | Mongoose ODM
                                                                                                  v
                                                                                +-----------------------------------+
                                                                                |     MongoDB Atlas (Replica Set)   |
                                                                                |  products, rolls, vendors,        |
                                                                                |  transactions, purchases,         |
                                                                                |  settings, counters               |
                                                                                +-----------------------------------+
```

---

## 6. Project Folder Structure

```text
Inventory Management Website/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.ts                 # Mongoose connection, status, SRV DNS fallback
│   │   │   └── env.ts                # Environment variable loader (backend/.env)
│   │   ├── controllers/              # Route handlers + Zod schemas
│   │   ├── middleware/               # errorHandler.ts, notFound.ts, validateRequest.ts
│   │   ├── models/                   # Product, Roll, Vendor, Transaction, Purchase, Settings, Counter
│   │   ├── routes/                   # Express routers for each resource
│   │   ├── services/
│   │   │   └── inventoryService.ts   # Transactional receive, cut, damage, adjust, metrics
│   │   ├── tests/
│   │   │   └── inventory.test.ts     # Vitest + Supertest + MongoMemoryReplSet suite
│   │   ├── types/
│   │   │   └── domain.ts             # Shared category & status enums
│   │   ├── utils/                    # AppError, asyncHandler, generateId, seedDatabase, transaction
│   │   ├── app.ts                    # Express app, Helmet, CORS, routes, /api/health
│   │   └── server.ts                 # HTTP server startup & graceful shutdown
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   └── vitest.config.ts
├── public/
│   ├── favicon.png
│   └── images/                       # Local product & facility JPEG assets
├── src/
│   ├── admin/                        # AdminPortal, Overview, Products, Vendors, Stock, Reports, Settings
│   ├── components/                   # brand.tsx (Logo, TapeRoll, ProductVisual, VendorMark), charts.tsx, ui.tsx
│   ├── data/                         # types.ts, seed.ts (categories & image mappings)
│   ├── employee/                     # EmployeePortal, Inventory, AddStock, Cutting, CutScene, StockHistory
│   ├── landing/                      # Landing, CategoryPage, Chrome, TapeFall
│   ├── lib/                          # api.ts (fetch client), store.tsx (React Context), router.tsx, format.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── index.html
├── package.json
├── render.yaml
├── tsconfig.json
├── vercel.json
└── vite.config.ts
```

---

## 7. Prerequisites

- **Node.js** `v20+` (verified with `v24.14.1`)
- **npm** `v10+` (verified with `11.11.0`)
- **MongoDB Atlas** account (free M0 cluster or higher; replica set required for multi-document ACID transactions)

---

## 8. Installation Instructions

Run from the project root directory:

```powershell
# 1. Install frontend dependencies
npm install

# 2. Install backend dependencies
npm --prefix backend install
```

---

## 9. Environment Configuration

> **Important Security Note:** Never commit actual `.env` or `backend/.env` files to GitHub. Only `.env.example` templates should be tracked in version control.

### Backend (`backend/.env`)

Create `backend/.env` from [`backend/.env.example`](backend/.env.example):

```powershell
Copy-Item backend\.env.example backend\.env
```

Variables in `backend/.env`:

| Variable | Description | Example |
|---|---|---|
| `PORT` | Port for the Express server | `5000` |
| `MONGODB_URI` | MongoDB Atlas connection string | `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/motobond_inventory?retryWrites=true&w=majority` |
| `CLIENT_URL` | Allowed frontend origin(s) for CORS (comma-separated) | `http://localhost:5173,http://localhost:8443` |
| `NODE_ENV` | Runtime environment (`development` or `production`) | `development` |

### Frontend (`.env`)

Create `.env` in the project root from [`.env.example`](.env.example):

```powershell
Copy-Item .env.example .env
```

Variables in `.env`:

| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | Base URL of the Express API | `http://localhost:5000/api` |

*(During local Vite development, [`vite.config.ts`](vite.config.ts) also proxies `/api` requests to `http://localhost:5000` if `VITE_API_URL` is omitted.)*

---

## 10. Frontend Execution Instructions

Root [`package.json`](package.json) scripts:

- `npm run dev` — Starts the Vite development server (configured on port `8443` by default in `vite.config.ts`, or `PORT` env var).
- `npm run build` — Builds the production bundle into `dist/`.
- `npm run preview` — Previews the production `dist/` build locally.
- `npm run format` — Runs `oxfmt` code formatter.

Start the frontend:

```powershell
npm run dev
```

---

## 11. Backend Execution Instructions

[`backend/package.json`](backend/package.json) scripts:

- `npm --prefix backend run dev` — Runs `tsx watch src/server.ts` on `PORT` (default `5000`).
- `npm --prefix backend run build` — Compiles TypeScript to `backend/dist/`.
- `npm --prefix backend start` — Runs compiled `node dist/server.js`.
- `npm --prefix backend run typecheck` — Runs `tsc --noEmit`.
- `npm --prefix backend run seed` — Seeds MongoDB with initial products, vendors, rolls, purchases, and transactions.
- `npm --prefix backend test` — Runs the Vitest + Supertest + `mongodb-memory-server` test suite.

Start the backend:

```powershell
# Optional: seed initial dataset into MongoDB
npm --prefix backend run seed

# Start backend dev server
npm --prefix backend run dev
```

Verify the server is running by visiting `http://localhost:5000/api/health`.

---

## 12. Database Configuration

1. Create a cluster in **MongoDB Atlas** (M0 Free Tier or higher; Atlas clusters run as replica sets by default, which is required for `session.withTransaction` in [`backend/src/utils/transaction.ts`](backend/src/utils/transaction.ts)).
2. Under **Database Access**, create a database user with `readWrite` privileges.
3. Under **Network Access**, whitelist your development IP address (or `0.0.0.0/0` when deploying to Render).
4. Copy the driver connection string into `MONGODB_URI` inside `backend/.env`.
5. **Collections created automatically by Mongoose:** `products`, `rolls`, `vendors`, `transactions`, `purchases`, `settings`, `counters`.

*(Note: [`backend/src/config/db.ts`](backend/src/config/db.ts) includes an automatic public DNS fallback (`8.8.8.8`, `1.1.1.1`) if a local/ISP DNS resolver refuses `mongodb+srv://` SRV queries.)*

---

## 13. API Integration Overview

The frontend communicates with the backend through [`src/lib/api.ts`](src/lib/api.ts) and [`src/lib/store.tsx`](src/lib/store.tsx).

| Domain | Endpoints |
|---|---|
| **Health** | `GET /api/health` |
| **Products** | `GET /api/products`, `GET /api/products/:id`, `POST /api/products`, `PATCH /api/products/:id`, `PATCH /api/products/:id/status`, `DELETE /api/products/:id` |
| **Rolls & Operations** | `GET /api/rolls`, `GET /api/rolls/:id`, `GET /api/products/:id/rolls`, `POST /api/rolls/receive`, `POST /api/rolls/:id/cut`, `POST /api/rolls/:id/damage`, `POST /api/rolls/:id/adjust` |
| **Vendors** | `GET /api/vendors`, `GET /api/vendors/:id`, `POST /api/vendors`, `PATCH /api/vendors/:id`, `PATCH /api/vendors/:id/status` |
| **Transactions** | `GET /api/transactions`, `GET /api/transactions/export`, `GET /api/transactions/:id`, `GET /api/products/:id/transactions` |
| **Purchases** | `GET /api/purchases`, `GET /api/purchases/export`, `GET /api/purchases/:id`, `POST /api/purchases` |
| **Dashboard & Settings** | `GET /api/dashboard/summary`, `GET /api/dashboard/recent-movements`, `GET /api/dashboard/low-stock`, `GET /api/settings`, `PATCH /api/settings`, `POST /api/settings/reset-demo` |

---

## 14. Deployment Information

- **Frontend (Vercel — [`vercel.json`](vercel.json)):**
  - Framework: `vite`
  - Build command: `npm run build`
  - Output directory: `dist`
  - Environment variable on Vercel: `VITE_API_URL=https://<your-render-service>.onrender.com/api`
  - Rewrites exclude `/images/*`, `/assets/*`, `favicon.png`, and `robots.txt` so static assets are served directly.
  - Note: [`public/.gitattributes`](public/.gitattributes) excludes `public/images/*` and `favicon.png` from Git LFS pointers so Vercel serves real JPEG binaries.
- **Backend (Render — [`render.yaml`](render.yaml)):**
  - Root directory: `backend`
  - Build command: `npm install && npm run build`
  - Start command: `npm start`
  - Health check path: `/api/health`
  - Environment variables on Render: `NODE_ENV=production`, `PORT=10000`, `MONGODB_URI`, `CLIENT_URL=https://<your-vercel-app>.vercel.app`

---

## 15. Known Limitations & Notes

- **Demo Authentication:** Employee and Admin portals are intentionally accessible without login for academic evaluation. Authentication and role-based access control (RBAC) should be added before real production use.
- **UI-Only Placeholders:** The landing page Contact enquiry form (`src/landing/Landing.tsx`) and the Low-Stock `"Request"` button (`src/admin/Stock.tsx`) display client-side confirmation feedback rather than persisting separate enquiry/requisition collections.
- **Tape Categories Scope:** The frontend catalogue (`src/data/seed.ts` and `src/data/types.ts`) defines 13 tape families (8 original + 5 newly added frontend categories), while the backend `CATEGORY_IDS` enum (`backend/src/types/domain.ts`) currently validates the 8 original categories.
