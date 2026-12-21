# OrderSpeak AI · Distributor Dashboard

Nuxt 3 dashboard for distributors using OrderSpeak AI: review retailer voice/text orders, clarify drafts, manage orders, inventory and customers.

## Stack

- Nuxt 3 (pinned to 3.x) · Vue 3 `<script setup lang="ts">` · TypeScript (strict)
- Nuxt UI v3 + Tailwind CSS v4 (Nuxt UI v4 requires Nuxt 4, so v3 is used)
- Pinia (session/role only; server data stays in `useAsyncData` caches)
- Supabase Auth (`@supabase/supabase-js`, client-side) for sign-in; FastAPI is the authority on roles and permissions

## Getting started

Requires Node >= 22.12.

```bash
npm install
cp .env.example .env
npm run dev          # http://localhost:3000
npm run typecheck
npm run lint
```

| Variable | Default | Purpose |
|---|---|---|
| `NUXT_PUBLIC_API_MODE` | `mock` | `mock` serves typed fixtures; `live` calls FastAPI |
| `NUXT_PUBLIC_API_BASE_URL` | `http://localhost:8000/api/v1` | FastAPI base URL |
| `NUXT_PUBLIC_POLL_INTERVAL_MS` | `4000` | Inbox polling interval (fallback until real-time is agreed) |
| `NUXT_PUBLIC_SUPABASE_URL` | – | Supabase project URL (live mode) |
| `NUXT_PUBLIC_SUPABASE_ANON_KEY` | – | Supabase anon/publishable key (live mode). **Never** the service-role key |

In mock mode the login page offers the two demo accounts (no password); the choice is remembered in `localStorage`, and you can switch role or sign out from the user menu in the top bar.

## Authentication

- `plugins/auth.client.ts` provides `$auth` (`ready`, `signIn`, `signOut`). Live mode uses Supabase email + password; mock mode signs in the demo accounts.
- After Supabase sign-in the app calls FastAPI `GET /me` with the access token. **The role comes from that response, not from Supabase metadata**, so the backend stays the authority. `401` → session expired, `403`/`404` → "no dashboard access"; both sign out and explain why on the login page.
- `middleware/auth.global.ts` sends signed-out users to `/login?redirect=…` (same-app paths only) and keeps signed-in users off `/login`. Pages opt out with `definePageMeta({ isPublic: true })`.
- Supabase refreshes the token automatically; the session store picks up new tokens. Signing out in another tab signs this tab out too.
- Any `401` from FastAPI fires the `auth:unauthorized` hook, which signs out once even if several polling requests fail together.
- No self sign-up or password reset in the app: staff accounts are created by an administrator in Supabase.
- Backend needs: `GET /me` → `{ id, fullName, email, role }` with `role` of `order_clerk` or `inventory_manager`, and verification of the Supabase JWT on every request.

## Project structure

```
assets/css/        Tailwind + Nuxt UI theme (brand green palette)
components/
  common/          SectionPanel, StatusBadge, EmptyState, ErrorState, ConfirmDialog
  dashboard/       ClerkDashboard (Order desk), ManagerDashboard (Inventory overview), DashboardStats,
                   RequestList, RequestPreview, OrderWorklist, StockLevels, StockUpdatePanel
  inbox/           VoiceNotePlayer
  layout/          AppTopNav, AppSidebar, AppLogo, AppNavigation, NavCount, AppUserMenu, AppPage, MobileNavDrawer
composables/       useApi, useConversations, useDashboard, useNavigation, useExclusiveAudio,
                   usePermissions, useConfirmDialog, useMobileNav
constants/         apiRoutes, orderStatus, roles, navigation
mocks/             in-memory mock backend (fixtures, router, handlers)
pages/             one folder per module
plugins/           api ($fetch instance), mockSession
stores/            session (user, token, permissions)
types/             API contracts grouped by feature
utils/             formatting, ApiError normalization
```

## Role-based home dashboards

`pages/index.vue` shows a different home per role, following the PRD's split of duties. It only changes what is shown first; FastAPI still enforces permissions.

| | Order desk (order clerk: "reviews orders and handles exceptions") | Inventory overview (inventory manager: "manages products, prices, stock and orders") |
|---|---|---|
| Figures | Needs clarification · Unread messages · Awaiting retailer · Ready to fulfil | Low-stock products · Catalogue products · Orders to fulfil · Confirmed value |
| Main | Incoming requests (open drafts, clarification first) · Ready to fulfil (each row links to the order to review) | Stock levels: search, All / Low stock, 6 per page |
| Side (≥ 1280 px) | Selected request: latest voice note and transcript, order draft with flagged items, open question, reply box | Update stock for the selected product |
| Narrow screens | Tapping a request opens it in the Inbox | Tapping a product opens the update in a slide-over |

- **Clerks clarify, retailers confirm.** The request panel only sends replies (`POST /conversations/:id/messages`); suggested replies are the draft's `clarificationQuestions`. Nothing there confirms an order.
- **Stock updates send the counted units on hand** (`PATCH /products/:id` with `{ stockUnits }`), after a confirmation dialog. The "+N units from the current count" hint is display only. A "stock received" (+N) flow needs a backend endpoint that applies the delta, so the frontend never computes stock.
- **No product photos.** The catalogue dataset has no image URLs.
- **No extra endpoints.** Counts come from list `total`s (`GET /orders?status=confirmed|ready`, `GET /products?pageSize=1`) and `GET /dashboard/summary`. Orders list newest first; a backend sort (oldest confirmed first) would suit fulfilment better.

## API layer

- Feature code calls `useApi()` (`get`, `post`, `patch`, `remove`, `download`), never `$fetch` directly.
- `plugins/api.ts` sets the base URL, attaches `Authorization: Bearer <Supabase access token>`, and signs out on `401`.
- All failures are normalized to `ApiError` (`status`, `code`, `message`), including FastAPI `detail` payloads.
- In mock mode, requests go to `mocks/handlers.ts`, an in-memory backend with ~250–650 ms simulated latency. Switching to live only requires `NUXT_PUBLIC_API_MODE=live`.
- Backend paths live in `constants/apiRoutes.ts`; rename them there once FastAPI routes are confirmed.

### Provisional mock contract

> These endpoints and shapes are **assumptions** pending the FastAPI contract. See `types/` for response shapes.

| Method | Path | Response |
|---|---|---|
| GET | `/me` | `SessionUser` `{ id, fullName, email, role }` for the Supabase user in the bearer token; `403` if the account is not dashboard staff |
| GET | `/dashboard/summary` | `DashboardSummary` (the dashboards use `needsClarificationCount`, `lowStockProducts`, `confirmedOrderValue`) |
| GET | `/conversations` | `Conversation[]` (includes provisional `activeOrder`, `pendingQuestion`, `latestVoiceNote`; requested from backend) |
| GET | `/conversations/:id/messages?since=` | `Message[]`; with `since` (ISO time) returns only messages created or updated after it, used by 4 s polling. `Message.updatedAt` is provisional |
| POST | `/conversations/:id/messages` | body `{ text }` → staff reply `Message` (provisional; 422 on empty text) |
| GET | `/conversations/:id/draft` | `OrderDraft \| null`: items with `matchStatus`, nullable `total`, `clarificationQuestions` (provisional) |
| POST | `/conversations/:id/read` | marks the conversation read, `204` (provisional) |
| POST | `/__mock/simulate-incoming` | **mock only**: new retailer voice note that runs through transcribing → extracting → needs clarification |
| GET | `/orders?status=&search=&customerId=&page=&pageSize=` | `PaginatedResponse<OrderSummary>`; filtering and paging are server-side |
| GET | `/orders/:id` | `Order` with items; `subtotal`/`total` null until priced |
| POST | `/orders/:id/fulfil` | → updated `Order` (provisional). Shown only for `confirmed`; 409 if no longer allowed |
| POST | `/orders/:id/cancel` | → updated `Order` (provisional). Eligibility is the backend's call; the UI shows it for draft, needs clarification, awaiting retailer and confirmed, and expects stock to be released once for confirmed orders |
| GET | `/orders/:id/invoice` | PDF blob, available when `hasInvoice` (the mock builds a simple PDF) |
| GET | `/orders?search&status&customerId&page&pageSize` | `PaginatedResponse<OrderSummary>` |
| GET | `/orders/:id` | `Order` |
| GET | `/products?search&isLowStock&page&pageSize` | `PaginatedResponse<Product>`. `isLowStock` is decided by the backend; the UI applies no threshold. `brand`/`category` filters exist in the type but are unused until the backend offers a list of values |
| PATCH | `/products/:id` | body: any of `wholesaleUnitPrice`, `wholesaleCartonPrice`, `retailUnitPrice`, `stockUnits` (absolute count on hand) → updated `Product` (provisional; inventory manager only) |
| POST | `/products/import` | multipart `file` (CSV, columns in `constants/productImport.ts`, matched by SKU) → `{ createdCount, updatedCount, skippedCount, errors: [{ row, sku, message }] }` (provisional; inventory manager only) |
| GET | `/customers?search&page&pageSize` | `PaginatedResponse<Customer>`; `totalOrders` and `lastOrderAt` computed by the backend. Search covers shop, owner, phone, area and city. Retailer history uses `GET /orders?customerId=` |
| GET | `/customers/:id` | `Customer` |

Orders in `draft` or `needs_clarification` have `total: null` (shown as "Pending"), because the backend prices an order only once it's ready for retailer approval.

Write endpoints (replies, fulfil/cancel, stock/price updates, CSV import, invoice download) will be added with their modules.

## WhatsApp Cloud API (test setup, for the backend)

A Meta app with the WhatsApp use case exists for the hackathon demo. The frontend never talks to WhatsApp; FastAPI does.

| | Value |
|---|---|
| Meta app | OrderSpeak AI Demo (App ID `3736495976514621`) |
| Business portfolio | ID `303772483851266` (unverified; fine for the test number) |
| Test number | +1 555 655 5735 (can message up to 5 verified recipient numbers) |
| Phone number ID | `1509134798947423` |
| WhatsApp Business Account ID | `29741189288876383` |

Still to do on the backend side:
- **Access token:** the token generated on the API Setup page expires after 24 hours. Create a System User token in Business Settings for anything longer. Keep it, and the app secret, in backend env only, never in this repo.
- **Webhook:** set the callback URL and verify token under WhatsApp → Configuration once FastAPI has a public endpoint, and subscribe to `messages`.
- **Access:** ask the app owner to add you under App roles → Roles rather than sharing a login.

## Guided tour

A step-by-step tour (driver.js, MIT) walks new users through the dashboard, inbox, orders, products and customers, with steps that depend on the role. It starts by itself the first time each user opens the dashboard, and **Take the tour** in the account menu runs it again at any time.

- Steps live in `composables/useProductTour.ts`. Each names its page and a `data-tour="…"` element. Steps whose element is hidden at the current screen size are skipped.
- Finishing, closing or pressing Escape stores `orderspeak:tour-seen:v1:<user id>` in localStorage. Delete that key (or use the menu item) to see it again, for example before recording a demo.
- Text is under `tour.*` in the locale files.

## Languages (English and Urdu)

The whole app is available in English and Urdu, via `@nuxtjs/i18n`. The language button in the top bar and on the sign-in page switches between them. The choice is kept in the `orderspeak_locale` cookie.

- Strings live in `i18n/locales/en.json` and `i18n/locales/ur.json`. Every key must exist in both files.
- Urdu switches the page to right-to-left (`dir="rtl"`) and uses Noto Naskh Arabic. Use logical classes (`ms-`, `ps-`, `text-start`, `start-0`) rather than left/right ones, so layouts mirror correctly.
- Numbers stay in 0–9 digits in both languages. Dates, currency and relative times go through `utils/format.ts`, which follows the active language.
- Plain TypeScript code such as constants and helpers translates with `translate()` and `translatePlural()` from `utils/i18n.ts`. Label constants use getters, so they update when the language changes.
- Data from the backend (product names, retailer names, messages) is shown as-is. Where English data sits inside Urdu text, it uses `dir="auto"`, `dir="ltr"` or `isolate()` so it reads in the right order.
- The Urdu uses everyday trade words (دکاندار، بل، ریٹ، ڈرافٹ) rather than literal translations.

## Design system

Tokens live in `assets/css/main.css` (palettes, surfaces, type, layout) and `app.config.ts` (Nuxt UI component styling). Light theme only.

| Token | Value | Use |
|---|---|---|
| `petrol-500` / `primary` | `#174D4D` | Sidebar, primary actions, selected states |
| `petrol-600` | `#103B3B` | Primary hover, active nav item |
| `ochre-500` / `warning` | `#B87524` | Attention markers only (dots, stripes); never body text (3.7:1) |
| `ochre-700` | `#8A5416` | Amber text (6.3:1) |
| `bg-muted` | `#F5F4F0` | App background |
| `bg-default` | `#FFFFFF` | Panels, tables, header |
| `text-highlighted` | `#182524` | Primary text |
| `text-muted` | `#687572` | Secondary text; use on white surfaces (4.8:1), not on the app background (4.36:1) |
| `border-default` | `#E1E5DF` | Panel and table borders |
| `success` / `error` / `info` | `#287A55` / `#B94A48` / `#4A6670` | Status tones |

- **Type:** IBM Plex Sans (UI), IBM Plex Mono (order numbers, SKUs). Use the `figure` utility for prices, quantities and statistics (tabular, lining numerals).
- **Radii:** 4px base: 6px for controls, 8px for panels.
- **Surfaces:** borders instead of shadows; `SectionPanel` is the standard container (44px header, optional meta and actions, flush body for tables and lists).
- **Order statuses:** `constants/orderStatus.ts` maps each status to a tone; `STATUS_TONE_CLASSES` defines the chip and marker colours for each tone. Render statuses only with `StatusBadge`.
- **Shell:** petrol top navigation (`layouts/default.vue`). The previous sidebar shell is kept in `layouts/sidebar.vue`; set `APP_LAYOUT = 'sidebar'` in `constants/navigation.ts` to switch back. Below the `lg` breakpoint the top-nav shell uses a bottom tab bar (`MobileTabBar`); the sidebar shell keeps its slide-out drawer.
- **Amber is reserved** for things that need someone's attention (clarification requests, low stock).

## Business rules the UI respects

- Staff can clarify but **never confirm** an order on the retailer's behalf.
- Prices, totals, stock and status transitions come from the backend; the UI only displays them.
- Role checks in the UI are UX only; FastAPI enforces permissions.
