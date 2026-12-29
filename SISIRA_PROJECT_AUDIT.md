# Sisira Tyre House — Comprehensive Technical Audit

**Audit Date:** 2026-12-29  
**Stack:** Next.js 16.5.3 (App Router, Turbopack), TypeScript, Tailwind CSS v4, REST API Route Handlers, `data/store.json` JSON Persistence, In-Memory Token Auth, PayHere Integration  
**Scope:** Full-stack codebase inspection (no application files were modified during this audit).

---

## Executive Summary

Sisira Tyre House has a well-organized UI, clean domain logic (`src/lib/domain.ts`), and a complete set of storefront, admin, and delivery routes. However, **the application is currently a preview/prototype architecture and is not production-ready**.

The most critical blockers are:
1. **Ephemeral Client & Server Auth State:** Auth tokens are stored only in React `useState` (`src/context/AuthContext.tsx`) and server sessions live in an in-memory `Map` (`src/server/auth.ts`). Refreshing the browser logs users out; restarting the server invalidates all sessions.
2. **Flat-File JSON Persistence (`data/store.json`):** Single-process in-memory caching with synchronous `fs.writeFileSync` + `fs.renameSync` (`src/server/store.ts`) is unsafe for concurrent/multi-instance/serverless deployments and has unbounded array growth.
3. **Incomplete & Broken PayHere Integration:** `CheckoutPage.tsx` does not redirect or submit a form to PayHere, and `POST /api/payments/payhere/notify` parses `req.json()` instead of `application/x-www-form-urlencoded` (`req.formData()`).
4. **Client-Only Rendering for Storefront:** All App Router pages delegate to `'use client'` views, forfeiting Next.js SSR/ISR SEO benefits and per-product metadata.

---

## Module Status Matrix

| # | Module / Area | Classification | Key Finding |
|---|---|---|---|
| 1 | Project Structure & Architecture | **Implemented but requires fixes** | Clean App Router layout, but all pages are `'use client'`, `strict: false` in TS, and legacy Vite/Express deps remain in `package.json`. |
| 2 | Customer Storefront Functionality | **Implemented but requires fixes** | All storefront pages work, but `localStorage` cart init risks SSR hydration mismatch and product reviews are read-only. |
| 3 | Product Catalogue & Tyre Finder | **Fully implemented** (with minor UX limits) | Filtering, sorting, pagination, and sidewall size matching work end-to-end via `/api/products`. |
| 4 | Shopping Cart & Checkout | **Implemented but requires fixes** | Server-verified quote works, but saved address selector is missing, promo codes are hardcoded, and PayHere checkout handoff is missing. |
| 5 | Order Creation & Stock Management | **Implemented but requires fixes** | Atomic stock deduction & `InventoryTransaction` logging exist, but unpaid orders lock stock indefinitely and idempotency map is unbounded. |
| 6 | PayHere Integration & Verification | **Partially implemented** (broken webhook) | MD5 signature helper exists, but checkout never redirects to PayHere and IPN webhook expects JSON instead of form-encoded data. |
| 7 | Order Tracking & Delivery Management | **Fully implemented** (polling-based) | 7-stage timeline, phone+order verification, 15s polling, and driver status transitions work cleanly. |
| 8 | Driver GPS Functionality | **Partially implemented** | One-shot `navigator.geolocation` + coordinate persistence work, but there is no continuous `watchPosition` or interactive map UI. |
| 9 | Customer Auth & Authorization | **Implemented but requires fixes** | `scrypt` hashing works, but tokens vanish on page reload, password reset is a stub, and demo login is active unless env passcode is set. |
| 10 | Admin Dashboard & Role Permissions | **Implemented but requires fixes** | Full CRUD, charts, CSV reports, and role checks exist, but `PUT /api/admin/content` lacks Zod validation and brand/category deletes leave orphans. |
| 11 | API Security & Validation | **Implemented but requires fixes** | Zod is used on most routes, but rate limiter trusts `x-forwarded-for`, `PUT /api/admin/content` is unvalidated, and status transitions lack guards. |
| 12 | JSON Persistence & Concurrency | **Implemented but requires fixes** (Prod blocker) | Synchronous full-file rewrites, no locking, unbounded logs/orders, incompatible with serverless/multi-worker hosting. |
| 13 | Responsive UI & Mobile Experience | **Fully implemented** | Mobile drawers, responsive grids, and filter toggles are implemented across storefront, admin, and delivery views. |
| 14 | SEO & Performance | **Partially implemented** | `robots.ts`, `sitemap.ts`, and root JSON-LD exist, but `'use client'` pages prevent SSR HTML and dynamic product metadata. |
| 15 | Production Deployment Readiness | **Not implemented** (Blocked) | Blocked by JSON DB, in-memory sessions, broken PayHere flow, unused env integrations, and client-memory auth. |

---

## Detailed Findings by Area

### 1. Project Structure and Architecture
- **Current State:** Migrated to Next.js 16 App Router (`src/app/(store)/*`, `src/app/admin/*`, `src/app/delivery/*`, `src/app/api/*`) with views in `src/views/*`, shared domain logic in `src/lib/domain.ts`, and server helpers in `src/server/*`.
- **Issues Found:**
  - Every route under `src/app/` renders a `'use client'` view component. No Server Components fetch data on the server; the entire storefront bootstraps via client-side `GET /api/bootstrap` in `StoreContext.tsx`.
  - `tsconfig.json` has `"strict": false` (with `strictNullChecks: true`).
  - `package.json` still includes unused Vite/Express/React Router dependencies (`vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `express`, `@types/express`, `react-router-dom`, `esbuild`, `autoprefixer`).

### 2. Customer Storefront Functionality
- **Current State:** Home, Shop, Product Detail, Tyre Finder, Cart, Checkout, Track Order, About, Contact, and Account pages are implemented.
- **Issues Found:**
  - **SSR Hydration Risk (`src/context/StoreContext.tsx`):** `useState<CartItem[]>(() => loadSavedCart())` reads `window.localStorage` during initialization. On SSR, `cartCount` is `0`; on the client, if `localStorage` has items, initial render differs from server HTML.
  - **Read-Only Reviews (`src/views/ProductDetailPage.tsx`):** Product reviews render from seed data, but there is no UI or API endpoint to submit new customer reviews.
  - **Client Cart Stock Guard:** `addToCart` in `StoreContext.tsx` caps at 20/40 units without checking `product.stock` (though `CartPage.tsx` and `POST /api/orders` catch insufficient stock later).

### 3. Product Catalogue and Tyre Finder
- **Current State:** `GET /api/products` and `filterAndSortProducts` (`src/lib/domain.ts`) support search, brand, category, width, aspect ratio, rim diameter, price range, in-stock, offers-only, sorting, and pagination. `TyreFinderPage.tsx` syncs query parameters with Next.js navigation.
- **Limitations:**
  - Vehicle compatibility search only performs substring matching against `spec.vehicleCompatibility` rather than a structured Make/Model/Year fitment index.

### 4. Shopping Cart and Checkout
- **Current State:** `POST /api/cart/quote` validates items and computes server-authoritative totals (`calculateOrderTotals`).
- **Issues Found:**
  - **No Saved Address Selector (`src/views/CheckoutPage.tsx`):** Logged-in customers with multiple saved addresses cannot pick between them; only `defaultAddr` is read on initial state mount.
  - **Hardcoded Promo Codes (`src/lib/domain.ts`):** `PROMO_CODES` (`SISIRA5`, `TYRE10`) are hardcoded constants instead of being managed in `store.json` / Admin CMS.
  - **PayHere Checkout Missing:** Selecting `PAYHERE` submits `POST /api/orders` and stops at a confirmation screen with a sandbox notice—no PayHere payment gateway handoff occurs.

### 5. Order Creation and Stock Management
- **Current State:** `POST /api/orders` validates payloads with Zod, checks enabled payment methods, verifies stock, deducts inventory, writes `InventoryTransaction` (`ORDER_RESERVED`), creates `PaymentRecord`, and queues admin low-stock notifications.
- **Critical Bugs & Risks:**
  - **Unpaid Orders Lock Stock Forever:** Stock is deducted immediately on `ORDER_PLACED` even for `PAYHERE` and `BANK_TRANSFER`. Abandoned PayHere checkouts never expire or release reserved stock.
  - **Order Number Collision Risk (`src/server/store.ts`):** `generateOrderNumber(store.orders.length)` derives sequence from array length + 4 random hex chars; concurrent requests or deletions can collide.
  - **Unbounded Idempotency Map (`src/app/api/orders/route.ts`):** `recentIdempotencyKeys` in `globalThis` has no TTL or max size, leaking memory over time and failing across restarts.
  - **Partial Restock Logic (`src/app/api/admin/orders/[id]/route.ts`):** Restocks only when transitioning into `CANCELLED` from non-`CANCELLED`. Transitioning `CANCELLED` back to an active status does not re-deduct stock, and `RETURNED` does not restock.

### 6. PayHere Integration and Payment Verification
- **Current State:** `verifyPayHereMd5Signature` exists in `src/server/auth.ts`, and `POST /api/payments/payhere/notify` exists.
- **Critical Bugs & Missing Pieces:**
  - **Broken Webhook Body Parsing (`src/app/api/payments/payhere/notify/route.ts`):** Calls `readJsonBody(req)` (`req.json()`). PayHere sends server-to-server IPN notifications as `application/x-www-form-urlencoded` (`req.formData()`), so real PayHere callbacks will fail with `400 Missing required PayHere notification parameters`.
  - **Missing Amount & Currency Verification:** The notify handler verifies `md5sig` but does **not** check that `Number(payhere_amount) === order.total` or `payhere_currency === 'LKR'`.
  - **Missing Checkout Initiation:** No server endpoint generates the PayHere checkout hash (`merchant_id + order_id + amount + currency + md5(secret)`) and `CheckoutPage.tsx` never posts to `sandbox.payhere.lk/pay/checkout` or `www.payhere.lk/pay/checkout`.
  - **Unused Gateway Env Vars:** `WEBXPAY_MERCHANT_ID` and `WEBXPAY_SECRET_KEY` in `.env.example` have no implementation.

### 7. Order Tracking and Delivery Management
- **Current State:** `POST /api/orders/track` verifies `orderNumber` + normalized `phone` and returns a sanitized order view. `TrackOrderPage.tsx` polls every 15 seconds. `DeliveryPortalPage.tsx` allows riders to accept assignments and update allowed statuses (`getAllowedStatusUpdates`).
- **Gaps:**
  - `DELIVERED` automatically marks `COD` orders as `PAID`, which is good, but there is no proof-of-delivery (signature or photo upload) or customer SMS/email notification dispatch.

### 8. Driver GPS Functionality
- **Current State:** `DeliveryPortalPage.tsx` calls `navigator.geolocation.getCurrentPosition` on button click and sends `lat`, `lng`, `accuracy` to `PATCH /api/delivery/assignments/[id]/location`.
- **Gaps:**
  - Uses one-shot `getCurrentPosition` instead of `watchPosition` for live movement updates.
  - `TrackOrderPage.tsx` displays raw latitude/longitude text rather than an interactive map component.

### 9. Customer Authentication and Authorization
- **Current State:** Passwords use Node `crypto.scryptSync` with random 16-byte salts and `crypto.timingSafeEqual`. Role checks (`requireAuthUser`, `requireRoleUser`) protect `/api/account/*`, `/api/admin/*`, and `/api/delivery/*`.
- **Critical Issues:**
  - **No Session Persistence on Client (`src/context/AuthContext.tsx`):** `token` is held solely in React `useState`. Reloading the browser (`F5`) or opening `/admin`, `/delivery`, or `/account` directly wipes auth state and redirects to `/login`.
  - **In-Memory Server Sessions (`src/server/auth.ts`):** `sessions` Map is lost on server restart and cannot scale horizontally.
  - **Password Reset Stub (`src/app/api/auth/password-reset/route.ts`):** Returns a success message without generating a reset token or sending an email (`SMTP_*` variables are unused).
  - **Dangerous Preview Default:** If `ADMIN_BOOTSTRAP_PASSCODE` is unset in production, `/api/auth/demo-login` remains enabled, allowing anyone to sign in as `ADMIN` with one click.

### 10. Admin Dashboard and Role Permissions
- **Current State:** Overview KPIs, Recharts bar charts, Products/Brands/Categories CRUD, Inventory adjustments, Order/Delivery assignment, Payments, Customers, Enquiries, CSV Reports, and CMS/Staff management are implemented.
- **Issues Found:**
  - **Unvalidated CMS Update (`src/app/api/admin/content/route.ts`):** `PUT /api/admin/content` spreads raw request body (`...patch`) into `store.websiteContent` without a Zod schema.
  - **Orphaned References:** Deleting a brand or category does not check or prevent deletion when products still reference `brandId` or `categoryId`.
  - **Client-Only Route Guard (`src/views/admin/AdminLayout.tsx`):** Route protection is client-side only (though underlying `/api/admin/*` routes are protected by `requireRoleUser`).

### 11. API Security and Validation
- **Strengths:** Zod validation on most endpoints, `isSafeHttpUrl` preventing `javascript:`/`data:` image URLs, `scrypt` + `timingSafeEqual`, and role-based API guards.
- **Vulnerabilities:**
  - **Spoofable Rate Limiter (`src/server/auth.ts`):** `checkRateLimit` reads `x-forwarded-for` without trusted proxy validation and stores buckets in an unbounded in-memory `Map`.
  - **Weak Validation on Patch Routes:** `PUT /api/admin/content`, `PATCH /api/admin/payments/[id]`, and `PATCH /api/admin/enquiries/[id]` lack Zod schemas.
  - **Unrestricted Admin Order Transitions:** Admins can jump between any statuses (including `CANCELLED` -> `DELIVERED`) without inventory reconciliation.

### 12. JSON Persistence Reliability and Concurrency Risks
- **Critical Production Blocker (`src/server/store.ts`):**
  - **Single-Process Assumption:** `globalForStore.__sisiraStoreState` caches the entire database in RAM. Multiple Next.js workers or serverless functions will diverge and overwrite each other's `data/store.json`.
  - **Blocking I/O & No Locking:** Every mutation synchronously serializes the entire `DatabaseState` (`JSON.stringify`) and writes to disk (`fs.writeFileSync` + `fs.renameSync`), blocking the event loop.
  - **Unbounded Growth:** `orders`, `payments`, `inventoryTransactions`, `enquiries`, and `products` grow without pagination/archival in `store.json` (only `auditLogs` and `notifications` are capped at 200).
  - **Ephemeral Cloud Filesystems:** Platforms like Vercel/Cloud Run/Heroku do not persist local filesystem writes across deploys or instances.

### 13. Responsive UI and Mobile Experience
- **Current State:** Responsive grids, mobile navigation drawer (`StoreLayout.tsx`), mobile admin sidebar (`AdminLayout.tsx`), and mobile filter drawer (`ShopPage.tsx`) are all present and clean.
- **Minor Improvements:** Admin data tables rely on horizontal scrolling on narrow viewports rather than card-stacked mobile views.

### 14. SEO and Performance
- **Current State:** `src/app/robots.ts`, `src/app/sitemap.ts`, and root metadata/JSON-LD in `src/app/layout.tsx` are properly configured.
- **Issues Found:**
  - **Client-Side Storefront Rendering:** Because all pages render `'use client'` views, search engines and initial page loads receive loading skeletons rather than server-rendered product HTML.
  - **Missing Dynamic Product Metadata:** `/shop/[slug]` does not export `generateMetadata` for product-specific titles, descriptions, OpenGraph images, or `Product` JSON-LD structured data.
  - **Unoptimized Images:** `next.config.ts` sets `images: { unoptimized: true }` and `SafeImage.tsx` uses raw `<img>` tags instead of `next/image`.

### 15. Production Deployment Readiness
**Verdict: Not Ready for Production.**  
Deploying as-is will result in:
- Frequent user logouts on refresh (`useState` token) and server restarts (in-memory sessions).
- Data loss or corruption on serverless/multi-instance hosts (`store.json`).
- Non-functional PayHere payments and webhook failures.
- Risk of unauthorized admin access if `ADMIN_BOOTSTRAP_PASSCODE` is not explicitly configured.

---

## Prioritized Implementation Roadmap

### P0 — Critical Security & Data Integrity Issues
1. **Replace `store.json` with a Real Database:** Migrate `DatabaseState` to PostgreSQL (e.g., Prisma/Drizzle) or SQLite/LibSQL with proper transactions for atomic stock reservation and order creation.
2. **Persist Sessions Server-Side & Use `httpOnly` Cookies:** Store sessions in the database/Redis and issue signed `httpOnly`, `Secure`, `SameSite=Lax` cookies (using `SESSION_SECRET`) so browser refreshes preserve login state and Next.js middleware/Server Components can verify auth.
3. **Lock Down Demo/Bootstrap Auth in Production:** Disable `/api/auth/demo-login` and `/api/auth/bootstrap-staff` when `NODE_ENV === 'production'` regardless of `ADMIN_BOOTSTRAP_PASSCODE`.
4. **Fix PayHere Integration End-to-End:**
   - Add `POST /api/payments/payhere/checkout-params` to generate the server-side MD5 hash and return PayHere form fields.
   - Update `CheckoutPage.tsx` to submit the PayHere checkout form when `PAYHERE` is selected.
   - Update `POST /api/payments/payhere/notify` to parse `req.formData()`, verify `merchant_id`, `payhere_currency === 'LKR'`, and `Number(payhere_amount) === order.total` alongside `md5sig`.
5. **Validate `PUT /api/admin/content` with Zod:** Define a strict `websiteContentSchema` instead of spreading `req.body`.

### P1 — Essential Business Functionality
1. **Unpaid Order Expiry & Stock Release:** Add a background job or lazy expiration check to cancel abandoned `PAYHERE` orders after e.g. 30 minutes and restore reserved inventory.
2. **Real Password Reset Flow:** Implement signed, expiring reset tokens and wire `SMTP_*` email delivery (plus order confirmation emails).
3. **Saved Address Picker at Checkout:** Allow authenticated customers to select any saved address or add a new one during checkout.
4. **Order Transition & Referential Integrity Guards:** Reconcile stock if an admin re-opens a cancelled order or marks an order `RETURNED`; prevent deleting brands/categories in use by products.
5. **Database-Backed Promo Codes:** Move `PROMO_CODES` out of `src/lib/domain.ts` into the database and expose CRUD in the Admin Dashboard.

### P2 — User Experience & Improvements
1. **SSR / ISR for Storefront & Dynamic SEO:** Convert `/`, `/shop`, and `/shop/[slug]` to Server Components fetching from the DB, and add `generateMetadata` + `Product` JSON-LD on `/shop/[slug]`.
2. **Interactive Delivery Map & Continuous GPS:** Use `navigator.geolocation.watchPosition` in `DeliveryPortalPage.tsx` and render a map (e.g., Leaflet/OpenStreetMap) on `TrackOrderPage.tsx`.
3. **Customer Product Reviews:** Allow verified purchasers to submit ratings and reviews from `/shop/[slug]` or `/account/orders/[id]`.
4. **Clean Up Legacy Dependencies & Enable `strict: true`:** Remove unused Vite/Express/React Router packages from `package.json` and enable `"strict": true` in `tsconfig.json`.

### P3 — Future Enhancements
1. **Structured Vehicle Fitment Lookup:** Add Make / Model / Year -> Tyre Size mapping in Tyre Finder.
2. **Image Upload Pipeline:** Integrate `CLOUDINARY_CLOUD_NAME` for admin product/category image uploads.
3. **Real-Time Order Updates:** Replace 15s polling on `TrackOrderPage.tsx` with Server-Sent Events (SSE) or WebSockets.
4. **Proof of Delivery & Automated Notifications:** Add rider photo/signature capture and WhatsApp/SMS notifications via `WHATSAPP_BUSINESS_NUMBER`.
