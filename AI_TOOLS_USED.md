# AI Tools Used in Development

This document records the AI tools used to assist in designing, building, debugging, and deploying the **Motobond Industries Inventory Management System**.

---

## Important Distinction: Development Assistance vs. Application Features

- **AI-Assisted Development:** AI tools were used **during software development** by the developer to accelerate UI prototyping, backend scaffolding, TypeScript debugging, and deployment configuration.
- **Application Runtime:** The deployed Motobond Industries Inventory Management System itself is a **deterministic MERN web application** (React, Express, MongoDB). It does **not** embed or call any LLM/AI APIs at runtime; all inventory calculations, roll cuts, stock validations, and reports are executed by deterministic TypeScript business logic and MongoDB queries.

---

## 1. Figma AI / Figma Make

### Purpose
Rapid UI/UX design, visual system creation, and interactive frontend prototyping.

### How It Was Used
- Designed the industrial dark-graphite and brushed-metal visual identity tailored for an automotive adhesive tape manufacturer.
- Generated initial React + Tailwind CSS v4 component layouts for the landing page, Employee Workspace, and Admin Control Centre.
- Created custom SVG brand visuals (`TapeRoll`, `LogoMark`, `VendorMark`) and interactive tape-cutting animations (`CutScene`, `TapeFall`).

### Development Activities Supported
- Information architecture and responsive grid layouts across desktop, tablet, and mobile.
- Component library scaffolding (`Button`, `Modal`, `Pagination`, `StatusPill`, `TxBadge`, SVG charts).
- Initial client-side domain types (`src/data/types.ts`) and sample dataset generation (`src/data/seed.ts`).

### Example Prompts Used
- *"Design an industrial inventory management dashboard for an automotive adhesive tape company with an Employee Cutting Station and an Admin Control Centre using dark graphite and brushed metal surfaces."*
- *"Create an interactive SVG tape-cutting workspace where selecting a roll shows remaining length before and after the cut."*

---

## 2. Google Antigravity

### Purpose
AI-assisted full-stack engineering, codebase auditing, backend/database implementation, debugging, and build verification directly within the project workspace.

### How It Was Used
- Audited the frontend prototype to identify missing backend layers, `localStorage` dependencies, and API contract gaps.
- Implemented the complete Express.js + TypeScript + Mongoose backend (`backend/`) with MongoDB Atlas connectivity, atomic ID counters, and multi-document ACID transactions.
- Integrated the React frontend (`src/lib/api.ts`, `src/lib/store.tsx`, Employee & Admin portals) with the live REST APIs.
- Diagnosed and resolved real environment and deployment issues (MongoDB SRV DNS resolution fallback, Git LFS image pointer issue on Vercel, vendor card alignment, and TypeScript build checks).

### Development Activities Supported
- **Backend Development:** Mongoose schemas, Zod request validation, centralized error handling, REST controllers, and CSV export endpoints.
- **Database & Concurrency:** Replica-set transactions for stock receiving, cutting, damage reporting, and roll adjustments, verified with Vitest + Supertest + `mongodb-memory-server`.
- **Frontend Integration & UI Fixes:** Async state management, loading/error banners, product image/fallback rendering (`ProductVisual`), responsive Vendor grid alignment, and module icon colour styling.
- **Build & Test Verification:** Running `tsc --noEmit`, `npm run build`, and `vitest run` after edits.

### Example Prompts Used
- **Backend & MongoDB Integration:**
  *"Implement the Express + Mongoose backend for the existing Motobond Industries frontend, using MongoDB transactions for receiving stock, cutting individual rolls, and marking rolls damaged."*
- **Frontend Integration:**
  *"Replace localStorage in src/lib/store.tsx with async calls to src/lib/api.ts configured via VITE_API_URL, preserving all existing UI and no-login demo access."*
- **Error Debugging:**
  *"Backend startup fails with `querySrv ECONNREFUSED _mongodb._tcp.cluster1.kwnj3va.mongodb.net` on Windows. Diagnose why and fix MongoDB Atlas connection handling."*
- **UI & Deployment Fixes:**
  *"Product images at /images/branding.jpg fail to render on the deployed Vercel site. Inspect public/images, dist/images, and vercel.json to find and fix the root cause."*
  *"Fix the Vendors section alignment and horizontal overflow, add 5 more tape types to the frontend catalogue, and apply consistent module icon colours."*

---

## 3. ChatGPT

### Purpose
Early-stage requirement analysis, system architecture planning, prompt engineering, and deployment troubleshooting guidance.

### How It Was Used
- Clarified functional requirements for roll-level vs. aggregate SKU inventory tracking in manufacturing/converting workflows.
- Helped structure clear, phased engineering prompts for auditing and implementing the MERN stack.
- Provided guidance on environment variable separation (`.env` vs `.env.example`), CORS configuration, and hosting setup across Vercel, Render, and MongoDB Atlas.

### Development Activities Supported
- Requirement breakdown (receiving, partial roll cutting, damage write-off, audit trail).
- Prompt drafting and checklist creation for backend audits and QA verification.
- Deployment workflow planning (Vercel static/SPA hosting + Render Node web service + Atlas replica set).

### Example Prompts Used
- **Requirement Analysis & Architecture:**
  *"How should I structure MongoDB schemas for an adhesive tape inventory system where each physical roll must be tracked individually across multiple partial cuts?"*
- **Prompt Generation:**
  *"Write a structured technical audit prompt to inspect an existing React + Vite prototype before connecting an Express and MongoDB backend."*
- **Deployment Guidance:**
  *"What environment variables and CORS settings are required to connect a React Vite app hosted on Vercel to an Express API hosted on Render with MongoDB Atlas?"*
