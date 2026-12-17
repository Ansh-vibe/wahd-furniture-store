# WAHD — Furniture Store

Minimal cream/beige furniture e-commerce platform: WAHD logo, hero chair with
"WELCOME TO OUR FURNITURE", product cards with Buy now, Featured Products,
categories, best sellers, cart, cash-on-delivery checkout, my orders and an
admin console. Every product, stock count and order is real and persisted in
PostgreSQL — no mock/demo data in the UI.

> Labelled **MERN-style** in the original brief. The implemented stack follows
> the proven OFFSCRIPT deployment pattern instead of MongoDB: Next.js +
> Express + Prisma + PostgreSQL, which gives transactional stock handling
> that a document store cannot guarantee as simply.

## Live deployment

- **Web:** https://wahd-furniture-web.vercel.app
- **API health:** https://wahd-furniture-api.vercel.app/api/health
- **GitHub:** https://github.com/Ansh-vibe/wahd-furniture-store
- **Database:** Neon PostgreSQL (Vercel Marketplace); migrations + seed run
  during the API project's Vercel build (`backend/vercel.json`).

## Stack

- **Frontend (repo root):** Next.js App Router, React, TypeScript, Tailwind CSS
- **Backend (`backend/`):** Node.js, TypeScript, Express REST API
- **Database:** PostgreSQL with Prisma ORM and real migrations
- **Auth/security:** Zod validation, bcryptjs password hashing, JWT auth,
  USER/ADMIN roles re-read from DB per request, Helmet, explicit CORS
  allowlist, auth rate limiting, centralized errors
- **Tests:** Vitest (backend unit + frontend component), GitHub Actions CI
  with production dependency audit

## Features

- Landing: reference hero layout (side product cards + big chair welcome
  panel), Featured Products, category tiles, Best Sellers, story strip,
  testimonials, newsletter signup stored in the database, footer
- Shop: search, category pills, min/max price filter, sort, pagination
- Product detail: live stock, quantity stepper, add to cart / buy now,
  related products
- Cart: client state persisted in `localStorage`; prices and stock are
  re-validated on the server at checkout (client prices are never trusted)
- Checkout: creates the order in one transaction, locking product rows
  (`SELECT ... FOR UPDATE`, sorted lock order) and decrementing stock
  atomically — insufficient stock returns `409 INSUFFICIENT_STOCK`, so the
  store can never oversell. Payment is **cash on delivery**, clearly
  labelled; no fake online payment
- Auth: register/login; registration can never self-assign ADMIN
- My Orders: order history with item/price snapshots; cancel restores stock
  exactly once (double-cancel returns `409`)
- Admin console: real summary counts, product create/edit/delete (delete
  blocked when the product appears in orders), orders list with status
  updates, low-stock view
- Seed: 8 furniture products (Chairs/Tables/Sofas/Decor) with INR prices and
  real Unsplash photos in `public/images/`; admin provisioned only from
  `ADMIN_EMAIL`/`ADMIN_PASSWORD` env vars

## API

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health`, `/api/ready` | — | Health / DB readiness |
| POST | `/api/auth/register`, `/api/auth/login` | — | Auth (rate limited) |
| GET | `/api/auth/me` | User | Current user |
| GET | `/api/products?q&category&minPrice&maxPrice&featured&bestSeller&sort&order&page&pageSize` | — | Search products |
| GET | `/api/products/:id` | — | Product detail |
| POST/PUT/DELETE | `/api/products[/:id]` | Admin | Product CRUD |
| POST | `/api/orders/checkout` | User | COD checkout (atomic stock decrement) |
| GET | `/api/orders/me` | User | My orders |
| POST | `/api/orders/:id/cancel` | Owner | Cancel + restore stock once |
| POST | `/api/newsletter` | — | Newsletter signup |
| GET | `/api/admin/products` | Admin | All products incl. inactive |
| GET | `/api/admin/products/low-stock` | Admin | Stock ≤ 5 |
| GET | `/api/admin/orders?status=` | Admin | All orders |
| PATCH | `/api/admin/orders/:id/status` | Admin | Update order status |

## Run locally

```bash
# 1. Backend (needs a PostgreSQL database, e.g. wahd_dev)
cd backend
cp .env.example .env   # set DATABASE_URL, JWT_SECRET, ADMIN_EMAIL/PASSWORD
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev            # http://localhost:4000

# 2. Frontend (new terminal, repo root)
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:4000
npm install
npm run dev            # http://localhost:3000
```

## Verify

```bash
cd backend && npm run lint && npm run typecheck && npm run build && npm run test:unit
npm run lint && npm run typecheck && npm test && npm run build   # frontend, repo root
```

## Deployment (Vercel + Supabase, same pattern as OFFSCRIPT)

- **Frontend:** Vercel project at repo root; set `NEXT_PUBLIC_API_URL` to the
  deployed API URL.
- **Backend:** second Vercel project with root directory `backend/`.
  `backend/api/index.ts` adapts Express to a serverless handler and maps
  Supabase's `POSTGRES_PRISMA_URL`/`POSTGRES_URL` to `DATABASE_URL`;
  `backend/vercel.json` runs `prisma migrate deploy` + seed during build.
- **Env vars (API):** `JWT_SECRET`, `CORS_ORIGINS` (exact frontend origin),
  `ADMIN_EMAIL`, `ADMIN_PASSWORD`, plus the Supabase `POSTGRES_*` vars from
  the integration. Never commit real credentials.

## My AI Usage

This project was built with AI assistance (Muse Spark, Meta AI) for code
generation, UI implementation, tests and documentation, under human
direction. Design reference, product decisions and final verification were
human-led. Commits carry an AI co-author trailer.
