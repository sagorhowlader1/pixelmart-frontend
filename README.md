<img src="docs/images/pixelmart-homepage-preview.webp.png" alt="PixelMart homepage preview" width="100%" />

# PixelMart

![Next.js 15.5](https://img.shields.io/badge/Next.js-15.5-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19.1-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-5.1-729B1B?logo=vitest&logoColor=white)
![pnpm 10](https://img.shields.io/badge/pnpm-10.20-F69220?logo=pnpm&logoColor=white)

PixelMart is a **digital product marketplace** where creators publish and manage digital products, buyers discover products, build carts, place orders, and leave verified reviews, and administrators moderate the platform. This repository contains the **Next.js frontend only**.

> **Separate repositories:** the Express + MongoDB + Stripe + Gemini AI backend lives in a separate repository at [pixelmart-backend](https://github.com/sagorhowlader1/pixelmart-backend.git). The frontend communicates with it over REST using `NEXT_PUBLIC_API_BASE_URL` in client code and `API_BASE_URL` in server components.

## Project Overview

The frontend is a Next.js 15 App Router application written in TypeScript with Tailwind CSS and Shadcn-style UI components. Authentication is handled by Better Auth (Next.js route handler with MongoDB-backed sessions and JWT issuance), while marketplace data, payments, reviews, and AI recommendations are served by the separate PixelMart API.

Role-based navigation directs users to a Buyer, Seller, or Admin dashboard after sign-in. Public pages include the homepage, product catalog and detail pages, about, contact, terms, and privacy.

| Area | Implemented routes |
| --- | --- |
| Public | `/`, `/explore`, `/explore/[id]`, `/about`, `/contact`, `/privacy`, `/terms` |
| Auth | `/login`, `/register`, `/profile`, `/seller/apply`, `/api/auth/[...all]` |
| Shopping | `/cart`, `/checkout`, `/orders`, `/orders/[id]` |
| Dashboards | `/dashboard`, `/dashboard/buyer`, `/dashboard/buyer/reviews`, `/dashboard/seller`, `/dashboard/seller/products`, `/dashboard/seller/products/add`, `/dashboard/seller/products/[id]/edit`, `/dashboard/seller/reviews`, `/dashboard/admin`, `/dashboard/admin/reviews`, `/dashboard/admin/users`, `/admin/categories`, `/admin/orders`, `/admin/payments`, `/admin/products`, `/admin/seller-applications` |

## Key Features

**Buyer**
- Registration and sign-in with email/password (plus optional Google sign-in when configured on the server), with profile management and role-based dashboard redirection.
- Product discovery through search, category/price filtering, sorting, and pagination, plus homepage featured products, trending products, creators, recent reviews, and AI recommendations.
- Cart management, order placement, and Stripe Checkout payment initiation from the order page; payment status is refreshed from the API rather than inferred from the browser redirect.
- Verified-buyer product reviews (create, edit, delete) and read-only seller responses.
- Seller application submission (`/seller/apply`) and buyer dashboard statistics.

**Seller**
- Seller application workflow and role-gated seller dashboard with overview statistics (products, orders, revenue, reviews).
- Product creation and editing with image upload (JPEG, PNG, or WebP up to 5 MB, handled via the API), status badges, and rejection reasons.
- Listing and responding to customer reviews for their own products.

**Admin**
- Seller application approval/rejection with a required reason, and product moderation (publish/reject).
- Category, order, and payment management screens.
- User management with search, pagination, role changes, and block/unblock controls, plus review moderation (removal with reason).
- Admin dashboard statistics.

**Not yet implemented:** protected digital file downloads are not available. Checkout explicitly notes that no downloads are included yet, and the homepage labels instant downloads as "Coming Soon".

## Technology Stack

Verified direct dependencies and usage in this frontend repository:

| Layer | Technologies |
| --- | --- |
| Framework | Next.js 15.5 (App Router, React Server Components), React 19.1 |
| Language | TypeScript 5.9 |
| Styling & UI | Tailwind CSS 3.4, Shadcn UI (`components.json`, `components/ui/`), Radix UI (`@radix-ui/react-slot` in `components/ui/button.tsx`), class-variance-authority, clsx, tailwind-merge |
| Animation | Motion 15 (`motion` direct dependency, imported via `motion/react` in `components/animation/` and interactive components) |
| Authentication | Better Auth 1.7 (`better-auth`, `@better-auth/mongo-adapter`, `mongodb`): email/password, optional Google sign-in, JWT plugin, rate limiting; `/api/auth/[...all]` route handler |
| Shared contracts | `@pixelmart/shared` (nested workspace package: Zod schemas, types, constants, URL helpers) |
| REST API integration | Typed clients in `lib/` (`*-api.ts`) using the shared `API_ROUTES` constants and Better Auth JWTs |
| Testing & tooling | Vitest 5.1, jsdom, ESLint 9, pnpm 10.20 via Corepack |

**Backend-handled integrations (not executed by this frontend):** Stripe Checkout sessions and signed webhooks, Google Gemini AI recommendations, ImgBB image hosting, and Express/MongoDB API routes are implemented in the separate [pixelmart-backend](https://github.com/sagorhowlader1/pixelmart-backend.git) repository. This frontend initiates Stripe payments and requests Gemini recommendations through REST calls and redirects to HTTPS Stripe URLs returned by the API (`lib/orders-api.ts`). Neither the Stripe SDK nor `@google/genai` is installed here.

> Not installed or used in this repository: Lucide Icons, React Testing Library, and `framer-motion` (the installed animation package is `motion`).

## Project Structure

```text
pixelmart-frontend/
├─ app/                          # App Router routes, layouts, dashboards, Better Auth handler
│  ├─ api/auth/[...all]/route.ts # Better Auth GET/POST/PUT/PATCH/DELETE handler
│  ├─ admin/, dashboard/, explore/, orders/, checkout/, cart/, login/, register/ ...
│  ├── globals.css
│  └── layout.tsx, page.tsx, not-found.tsx
├─ components/                   # Feature and UI components
│  ├─ admin/, auth/, cart/, catalog/, checkout/, dashboard/
│  ├─ home/                      # Hero, featured/trending products, creators, reviews, AI recommendations
│  ├─ layout/, orders/, reviews/, seller/, shared/, animation/, ui/
├─ lib/                          # API clients, auth client/config, env helpers, cart/order logic, theme
├─ packages/shared/              # Nested @pixelmart/shared workspace package (src/, built to dist/)
├─ public/                       # Static assets (icons, images)
├─ docs/images/                  # Documentation screenshots
├─ test/                         # Vitest setup
├─ components.json, tailwind.config.ts, next.config.ts, tsconfig.json, vitest.config.ts
├─ pnpm-workspace.yaml, pnpm-lock.yaml, package.json
└─ .gitignore                    # Ignores .env and .env.* (except !.env.example)
```

## Installation & Setup

Clone and install the standalone frontend repository directly:

```bash
git clone https://github.com/sagorhowlader1/pixelmart-frontend.git
cd pixelmart-frontend
corepack enable
corepack pnpm install
corepack pnpm run build:shared
```

Prerequisites: **Node.js 20.9+**, **Corepack** with `pnpm@10.20.0` (pinned in `package.json`), a running **MongoDB** instance for Better Auth, and the separate **PixelMart backend API** running or reachable.

`pnpm-workspace.yaml` defines `packages/*`, so `corepack pnpm install` links `packages/shared` as the `@pixelmart/shared` workspace dependency. `build:shared` compiles it into `dist/` (gitignored); run it before `typecheck`, `test`, or `build`.

For a local `.env` file, place it at the **root of this cloned repository**. This repository does not ship a `.env.example`; use the verified frontend variables below and never commit real values. `lib/env.ts` loads `../../.env`, `../../.env.local`, `.env`, and `.env.local` in that order without overriding existing values.

**Alternative monorepo setup:** if this frontend is checked out as `apps/web` inside the full PixelMart monorepo alongside the backend, run `corepack pnpm install` and `corepack pnpm --filter @pixelmart/web run build:shared` from the monorepo root (or `cd apps/web` and use the same package scripts). The shared schema can then read the monorepo root `../../.env`.

## Environment Variables

Names below are verified from `lib/env.browser.ts`, `lib/env.ts`, `lib/auth.ts`, and `packages/shared/src/schemas/environment.ts`. Never put server-side secrets in `NEXT_PUBLIC_*` variables.

### Frontend and Better Auth runtime variables

| Variable | Scope | Status | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | Browser | Required | Base URL of the PixelMart API (e.g. `http://127.0.0.1:4000`); consumed by `lib/env.browser.ts` |
| `MONGODB_URI` | Server | Required | MongoDB connection string for the Better Auth MongoDB adapter (`lib/auth.ts`) |
| `MONGODB_DB_NAME` | Server | Required | Database name for Better Auth collections |
| `BETTER_AUTH_SECRET` | Server | Required | Secret used by Better Auth; `createAuth()` throws if unset |
| `BETTER_AUTH_URL` | Server | Optional | Auth base URL; falls back to the first `WEB_ORIGIN` via `getAuthBaseUrl()` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Server | Optional | Google sign-in button is enabled only when both are set (`isGoogleAuthConfigured()`) |

### Backend-owned values also read by the shared env schema

These configure the separately maintained backend. This frontend's `getWebEnvironment()` parses them through `@pixelmart/shared`, so they should be present in the environment when running the frontend (for example in a shared `.env`), but they do not replace backend configuration.

| Variable | Where it belongs | Purpose |
| --- | --- | --- |
| `API_BASE_URL` | Backend API URL | Passed to server components by `lib/env.ts` (`getWebApiBaseUrl()`) |
| `WEB_ORIGIN` | Backend CORS / trusted origins | Comma-separated frontend origins; also used by Better Auth `trustedOrigins` |
| `API_PORT` | Backend server | Validated by the shared env schema; not consumed by frontend code |

### Backend-only variables (configured in `pixelmart-backend`, not here)

| Variable | Purpose |
| --- | --- |
| `ADMIN_BOOTSTRAP_EMAILS` | Operator-only admin bootstrap allowlist |
| `IMGBB_API_KEY` | Server-side product image hosting via the API |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_CURRENCY` | Stripe Checkout sessions, webhook signature verification, and currency |
| `AI_API_KEY` | Server-side Google Gemini API key for recommendations |

## Available Scripts

Scripts from `package.json`:

| Script | Command | Description |
| --- | --- | --- |
| `dev` | `next dev` | Start the Next.js development server |
| `build:shared` | `corepack pnpm --dir packages/shared build` | Compile `@pixelmart/shared` into `dist/` |
| `build` | `corepack pnpm run build:shared && next build` | Build shared contracts, then production Next.js app |
| `start` | `next start` | Serve the production build |
| `typecheck` | `tsc --noEmit` | TypeScript type checking |
| `lint` | `eslint .` | ESLint checks |
| `test` | `vitest run` | Run the Vitest test suite |

## Running the Development Server

With MongoDB and the backend API running (default API URL `http://127.0.0.1:4000`), set `NEXT_PUBLIC_API_BASE_URL` to that API URL and start:

```bash
corepack pnpm dev
```

Open `http://localhost:3000` (Next.js automatically uses port 3001 if 3000 is occupied in development; the auth config permits both loopback ports). For a production run locally:

```bash
corepack pnpm build
corepack pnpm start
```

## Backend API Integration

Client API helpers in `lib/` attach the Better Auth JWT from `/api/auth/token` (`getApiJwt()` in `lib/auth-client.ts`) and call the backend defined by `NEXT_PUBLIC_API_BASE_URL`. Routes used by the frontend include:

| Area | Endpoints |
| --- | --- |
| Auth & health | `/api/auth/*` (Next.js), `/health`, `/api/protected/me` |
| Catalog | `GET /api/products`, `GET /api/categories`, `GET /api/creators`, `GET /api/reviews/recent` |
| Cart & orders | `/api/cart`, `/api/cart/items`, `/api/orders/checkout`, `/api/orders/:id`, `POST /api/orders/:id/payments/initiate` |
| Seller | `/api/products/mine`, `/api/products/images`, `/api/seller-applications` |
| Reviews | `/api/reviews/:reviewId/reply` and buyer/admin review routes |
| AI | `POST /api/recommendations` (Gemini-backed; frontend restricts the UI to signed-in Buyers) |
| Admin & dashboards | `/api/admin/products`, `/api/admin/seller-applications`, `/api/admin/users`, `/api/admin/orders`, `/api/admin/payments`, `/api/admin/dashboard/stats`, `/api/dashboard/seller/stats`, `/api/dashboard/buyer/stats` |

Stripe Checkout sessions and webhook verification (`/api/payments/stripe/webhook`) are performed exclusively by the backend. The frontend only redirects to HTTPS Stripe URLs returned by the payment initiation endpoint (`lib/orders-api.ts`) and re-reads order status from the API.

## Testing

```bash
corepack pnpm run build:shared
corepack pnpm test
corepack pnpm typecheck
corepack pnpm lint
corepack pnpm build
```

Vitest is configured in `vitest.config.ts` with the `@` alias mapped to the frontend root and `**/*.test.{ts,tsx}` as test files; `test/setup.ts` polyfills `IntersectionObserver` and `matchMedia` for Motion animations. Tests cover API clients, auth, cart/catalog/order helpers, UI components (rendered with `react-dom/server`), and shared schemas/utilities. React Testing Library is not installed.

## Deployment Information

- Build with `corepack pnpm build` (shared package first, then `next build`) and serve with `corepack pnpm start`. `next.config.ts` sets `reactStrictMode: true`, `poweredByHeader: false`, and `transpilePackages: ["@pixelmart/shared"]`.
- The repository contains a `.vercel/` directory, but **no verified live production URL is configured here**. Configure `NEXT_PUBLIC_API_BASE_URL` to the deployed backend URL and configure the backend's `WEB_ORIGIN` and `BETTER_AUTH_URL` for the deployed frontend origin.
- Deploy all server-side secrets only in the host environment; the browser bundle must receive only `NEXT_PUBLIC_API_BASE_URL`.

## Author / Contact

**sagorhowlader1** — [GitHub profile](https://github.com/sagorhowlader1) · [Frontend repository](https://github.com/sagorhowlader1/pixelmart-frontend.git) · [Backend repository](https://github.com/sagorhowlader1/pixelmart-backend.git) · Project contact: pixelmart@gmail.com
