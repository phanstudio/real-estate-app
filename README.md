# Urbanova Estates — Nigerian Real Estate Platform

A modern, architectural Nigerian real estate marketplace and multi-role management platform built with **React 19 + TypeScript + Tailwind CSS v4** and **FastAPI + SQLModel**.

## Highlights

- **Tailwind CSS v4** (`@tailwindcss/vite` + CSS-first `@theme` tokens in `frontend/src/index.css`):
  - **Public Marketplace**: Editorial Light Monochrome design inspired by modern architectural studios (`#FFFFFF` / `#F6F6F3` / `#0A0A0A`).
  - **Role Dashboards**: Arden-inspired frosted-glass bento widgets (`backdrop-blur-xl`) on neutral stone (`#EFEFE9`).
- **Universal Searchable Comboboxes**: Every dropdown/popup selector across search bars, property editors, partner pickers, RBAC tables, and Buyer Ledger filters uses custom accessible `<Combobox />` / `<MultiCombobox />` components (zero native `<select>` tags).
- **Backend-Driven RBAC (`admin`, `landlord`, `agent`, `customer`)**: Enforced on FastAPI via `require_permission(...)` and served dynamically to the frontend via `GET /api/auth/rbac`.
- **Property Draft & Admin Review Pipeline**: Uploaders (`landlord` / `agent`) create `draft` listings, link each other, and submit for Admin review. Only `published` (and `reserved`) listings appear publicly, and editing a `published` property automatically moves it back to `pending_review` until Admin re-approves.
- **Nigerian Domain Features**: `₦` (NGN) fee breakdowns (base + agency + legal + caution + service charge), State → City → Area locations, Title Document verification (`C of O`, `Governor's Consent`, `Deed of Assignment`), Inspection scheduling, and live WebSocket property inquiry chat.
- **Admin Buyer & Tenant Ledger ("Who Bought What")**: Customers place offers; Agents/Landlords mark offline payments as `payment_pending_verification`; Admins finalize deals into the immutable Buyer Ledger or log direct offline sales/rentals.

## Running Locally

### Backend
```bash
cd backend
.venv\Scripts\activate
uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Demo Accounts (`password: urbanova2026`)

| Role | Email | Default Route |
| :--- | :--- | :--- |
| **Admin** | `admin@urbanova.ng` | `/admin` |
| **Landlord** | `landlord@urbanova.ng` | `/studio` |
| **Agent** | `agent@urbanova.ng` | `/studio` |
| **Customer** | `customer@urbanova.ng` | `/account` |



####
we need passlib with argon2 not just argon2
we need to move the routes to it's own file
why s auth route not in route folder in the b.e
<!-- should regular users see admins?? -->
some endpoints are connected to the frontend.