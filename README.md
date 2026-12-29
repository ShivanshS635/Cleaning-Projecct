<div align="center">
  <img src="./client/public/shine-group-emblem.png" alt="Shine Group Emblem" width="84" />
  <h1>Shine Group — Cleaning Business Financial Ledger</h1>
  <p><strong>A full-stack MERN operations and financial management platform for daily cleaning job ledgers, account recovery tracking, independent expense management, period-based analytics, and formatted Excel reporting.</strong></p>
  <p>
    <code>React 19</code> · <code>Vite 6</code> · <code>Express 5</code> · <code>MongoDB / Mongoose 8</code> · <code>Recharts 2</code> · <code>ExcelJS 4</code>
  </p>
</div>

---

## Table of Contents

1. [Project Introduction](#1-project-introduction)
2. [Project Overview](#2-project-overview)
3. [Complete Feature Documentation](#3-complete-feature-documentation)
4. [Technology Stack](#4-technology-stack)
5. [System Architecture](#5-system-architecture)
6. [Complete Project Directory Structure](#6-complete-project-directory-structure)
7. [Frontend Architecture and Implementation](#7-frontend-architecture-and-implementation)
8. [UI/UX and Design System Documentation](#8-uiux-and-design-system-documentation)
9. [Backend Architecture](#9-backend-architecture)
10. [Database Design and MongoDB Schema Documentation](#10-database-design-and-mongodb-schema-documentation)
11. [Complete API Documentation](#11-complete-api-documentation)
12. [Business Logic and Calculation Engine](#12-business-logic-and-calculation-engine)
13. [Dashboard and Data Visualization](#13-dashboard-and-data-visualization)
14. [Excel Export Functionality](#14-excel-export-functionality)
15. [Installation and Local Development Setup](#15-installation-and-local-development-setup)
16. [Environment Variables](#16-environment-variables)
17. [Error Handling and Validation](#17-error-handling-and-validation)
18. [Security Considerations](#18-security-considerations)
19. [Deployment Architecture](#19-deployment-architecture)
20. [Testing and Quality Assurance](#20-testing-and-quality-assurance)
21. [Known Limitations](#21-known-limitations)
22. [Future Enhancements and Roadmap](#22-future-enhancements-and-roadmap)
23. [Contributing Guidelines](#23-contributing-guidelines)
24. [Screenshots](#24-screenshots)
25. [License](#25-license)
26. [Final Project Summary](#26-final-project-summary)

---

## 1. Project Introduction

**Shine Group** is a full-stack web application designed for managing the day-to-day financial records of a cleaning services business. In service businesses that coordinate multiple subcontractors across suburbs and receive payments through different channels (cleaner accounts, company accounts, or cash), spreadsheets quickly become error-prone—especially when distinguishing **money earned on paper** from **money actually recovered**, or when mixing operational expenses with job profit.

### Problem It Solves

- **Unrecovered payments distorting profit figures:** Cleaning jobs are often logged before payment is actually recovered from the holding account. Counting pending jobs inflates reported profit.
- **Conflating profit and expenses:** Combining gross job profit and operating expenses into a single net number obscures both revenue performance and spending behaviour.
- **Missing or inconsistent transaction dates:** Logging an expense after the fact requires recording the actual date the expense occurred rather than the timestamp the row was entered.
- **Manual reporting overhead:** Business owners need period-scoped analytics (daily, weekly, monthly, yearly) and clean, formula-backed Excel workbooks without re-formatting raw CSV files.

### Intended Users

- Cleaning business owners and operations managers tracking daily job economics.
- Bookkeepers and administrative staff reconciling cleaner payouts, account channels, pending recoveries, and business expenses.

### Primary Objectives and Capabilities

- Provide a single, responsive workspace usable on both desktop monitors and mobile phones.
- Track daily jobs independently from business expenses so each financial metric stands on its own.
- Gate all profit, cleaner payment, and account-breakdown calculations strictly behind **Account Recovery Status = `Completed`**.
- Deliver server-aggregated dashboards for Daily, Weekly, Monthly, and Yearly windows with zero-filled time-series charts.
- Export genuine Microsoft Excel (`.xlsx`) workbooks with styled headers, native date/number types, dynamic `SUMIF`/`SUM` formulas, and sortable `DATE_TIME` filenames.

---

## 2. Project Overview

The application is split into a **React/Vite single-page application** (`client/`) and an **Express 5 / Mongoose 8 REST API** (`server/`) backed by MongoDB.

### Core Modules and How They Work Together

| Module | Route / Layer | Responsibility |
| --- | --- | --- |
| **Overview / Dashboard** | `/` → `GET /api/dashboard` | Unified executive view with four time-period filters (`Daily`, `Weekly`, `Monthly`, `Yearly`), strictly separated **Profit Overview** and **Expense Overview** sections, time-series charts, account breakdown, inline recovery status updates, and period-scoped Excel exports. |
| **Daily Records Ledger** | `/daily` → `/api/daily` | Full CRUD ledger for cleaning jobs (`suburbName`, `cleanerName`, `cleanerAmount`, `account`, `accountRecoveryStatus`, `profit`, `entryDate`). Supports search, account filter, status filter, date-range filtering, inline status switching, summary tiles, and filtered `.xlsx` export. |
| **Expense Ledger** | `/expenses` → `/api/expenses` | Full CRUD ledger for business outlays (`description`, `amount`, `expenseDate`) with explicit date-picker support, legacy `createdAt` fallback handling, search/date-range filtering, all-time/view/average summary cards, and filtered `.xlsx` export. |
| **Date & Period Engine** | `server/src/utils/dateUtils.js` | Shared UTC calendar date validator, parser, period boundary calculator (`[start, end)`), and chart bucket generator handling month lengths, leap years, and year boundaries. |
| **Excel Reporting Engine** | `server/src/utils/excelExport.js` | Uses `exceljs` to build styled OOXML `.xlsx` workbooks with typed Excel dates, currency-formatted numbers, conditional status cells, frozen headers, auto-filters, and dynamic Excel formulas. |
| **Shared Client Utilities** | `client/src/utils/formatters.js` | Currency formatting, UTC-safe date input/display helpers, legacy-safe field accessors, local date parameter generation, export filename builder, and blob download handler with JSON error parsing. |

---

## 3. Complete Feature Documentation

### 3.1 Daily Cleaning Records Management (CRUD)

- **What it does:** Creates, reads, updates, and deletes daily cleaning job records with suburb, cleaner name, cleaner payment amount, account channel, account recovery status, profit, and transaction entry date.
- **Why it exists:** Serves as the single source of truth for operational job records and profit calculations.
- **User interaction:** On `/daily`, users click **Add daily record** to open the modal form, edit existing rows via the pencil icon, delete rows through a confirmation modal, and search/filter records directly in the toolbar.
- **Frontend implementation:** `client/src/pages/DailyData.jsx` loads records via `api.get("/daily")`, performs instant client-side filtering and sorting via `useMemo`, renders a data table on desktop and structured record cards on mobile (`≤ 760px`), and persists mutations via `POST /api/daily`, `PUT /api/daily/:id`, and `DELETE /api/daily/:id`.
- **Backend implementation:** `server/src/routes/dailyRoutes.js` routes to `server/src/controllers/dailyController.js`. A shared `buildDailyPipeline()` helper powers both `listDaily` and `exportDaily`. Create and update handlers explicitly pick allowed fields from `req.body`.
- **Database interaction:** Operates on the `DailyRecord` Mongoose model (`dailyrecords` collection). Reads use MongoDB aggregation pipelines (`$addFields`, `$match`, `$sort`, `$project`).
- **Business rules:**
  - `account` must be one of `'Cleaner Acc'`, `'Company Acc'`, or `'Cash'`.
  - `accountRecoveryStatus` must be `'Pending'` or `'Completed'` (defaults to `'Pending'`).
  - `cleanerAmount` must be `>= 0`. `profit` accepts any finite number (including negative values or `0`).
  - New records created without an explicit `entryDate` default to UTC midnight of the current UTC day.
- **Validations & edge cases:**
  - Frontend prevents empty text fields or blank numeric fields before submitting.
  - Backend rejects invalid `accountRecoveryStatus` values, empty/invalid `entryDate` strings, invalid MongoDB ObjectIds (`CastError` → `400`), and Mongoose schema violations (`ValidationError` → `400`).
  - Older records missing `entryDate` fall back to `createdAt` during sorting, filtering, and display.
  - Older records missing `accountRecoveryStatus` normalize to `'Pending'`.
  - Regular expression special characters in search queries are escaped with `escapeRegex()`.

### 3.2 Account Recovery Status Tracking & Inline Switching

- **What it does:** Tracks whether money for a daily record has been recovered (`Completed`) or is still awaiting recovery (`Pending`), independently of the `account` field (`Cleaner Acc` / `Company Acc` / `Cash`).
- **Why it exists:** Prevents unrecovered revenue from prematurely inflating profit reports while keeping operational records logged immediately.
- **User interaction:**
  - Users can select `Pending` or `Completed` inside the Create/Edit Daily Record modal.
  - Users can also switch status **directly from the table row or mobile card**—on both `/daily` and the **Recent daily records** section of `/`—without opening the Edit modal.
- **Frontend implementation:** Shared component `client/src/components/RecoveryStatusSelect.jsx` renders a styled badge-like `<select>` with a status dot, downward chevron, and inline spinner during requests.
  - On `DailyData.jsx`, `updatingStatusIds` (`Set`) tracks in-flight rows independently so multiple rows can be updated concurrently. Successful responses merge the updated record into local state and recompute summary tiles immediately.
  - On `Dashboard.jsx`, changing a status sends `PUT /api/daily/:id` and triggers `loadDashboard(period)` so every server-aggregated metric, chart, account breakdown, and recent record updates accurately.
- **Backend implementation:** `updateDaily()` updates only keys explicitly present in `req.body`, so sending `{ "accountRecoveryStatus": "Completed" }` safely modifies only that field without overwriting any other attribute.
- **Business rules:**
  - Only `Completed` records contribute to `totalProfit`, `totalCleanerAmount`, `accountBreakdown`, and Profit Activity charts.
  - Switching `Pending → Completed` immediately includes that record's profit and cleaner amount in calculations.
  - Switching `Completed → Pending` immediately excludes them.
- **Edge cases:** Missing, `null`, or unrecognized values on legacy documents are always normalized to `'Pending'` in both backend aggregations (`$cond`) and frontend display (`getRecoveryStatus()`).

### 3.3 Expense Management with Explicit Expense Date

- **What it does:** Tracks business outlays (`description`, `amount`, `expenseDate`) independently of daily job records and profit calculations.
- **Why it exists:** Ensures accurate period reporting based on when an expense **actually occurred**, not when it was entered into the app.
- **User interaction:** On `/expenses`, users add or edit expenses using a modal containing **Description**, **Amount ($)**, and **Expense date** (`<input type="date">`), delete via confirmation modal, and filter by description text or `FROM` / `TO` date range.
- **Frontend implementation:** `client/src/pages/Expenses.jsx` initializes new expenses with today's local date (`toLocalDateParam()`). When editing an existing record, it pre-fills `expenseDate` using `toDateInputValue(getExpenseDate(expense))`. Legacy records lacking `expenseDate` display their `createdAt` date with a `Recorded date` hint and display an informational note in the Edit modal explaining that saving will store the selected date.
- **Backend implementation:** `server/src/controllers/expenseController.js` uses `buildExpensePipeline()` to compute `effectiveDate` via `$convert` + `$ifNull` (falling back to `createdAt` for missing or corrupted date values), validates `expenseDate` on create/update via `parseInputDate()`, and stores date-only strings at UTC midnight (`YYYY-MM-DDT00:00:00.000Z`).
- **Validations & edge cases:**
  - `amount` must be `>= 0`.
  - Invalid calendar dates (such as `2026-02-31` or non-leap `2026-02-29`) are rejected by `parseDateOnly()` with HTTP `400`.
  - On update, explicitly passing `null` or `""` for `expenseDate` returns HTTP `400`; omitting `expenseDate` preserves the existing value.
  - Older documents without `expenseDate` remain readable, filterable, sortable, and editable without crashing.

### 3.4 Time-Period Filtered Overview Dashboard

- **What it does:** Aggregates business metrics across four selectable time horizons: **Daily**, **Weekly**, **Monthly** (default), and **Yearly**.
- **Why it exists:** Lets users evaluate short-term cash/job performance alongside longer-term trends using actual transaction dates.
- **User interaction:** A prominent top toolbar displays the active date range pill (for example, `27 Dec 2026 – 2 Jan 2027` or `Dec 2026`) and four segmented buttons. Clicking any button updates all metrics, charts, breakdowns, and tables on the screen.
- **Frontend implementation:** `client/src/pages/Dashboard.jsx` defaults `period` to `"monthly"` and issues a single `GET /api/dashboard?period=<period>&date=<YYYY-MM-DD>` request on mount, period change, or manual refresh. An `AbortController` ref cancels superseded in-flight requests so rapid button clicks never cause out-of-order UI updates.
- **Backend implementation:** `server/src/controllers/dashboardController.js` uses `getPeriodRange()` and runs exactly **two** parallel MongoDB aggregation pipelines (`Promise.all`) with `$facet`—one against `DailyRecord` and one against `Expense`.
- **Edge cases:**
  - Strict half-open UTC intervals (`[start, end)`) prevent future-dated records from leaking into current-period totals.
  - Works seamlessly across month boundaries, leap years (28 vs 29 days in February), and year boundaries (for example, December 27, 2026 – January 2, 2027).
  - If an invalid `date` parameter is sent, the backend falls back safely to today's UTC date; an invalid `period` returns HTTP `400`.

### 3.5 Separated Profit Overview and Expense Overview

- **What it does:** Reports Profit and Expenses as two completely distinct financial sections with separate colour systems, separate KPI grids, separate charts, and separate API objects (`profitOverview` and `expenseOverview`).
- **Why it exists:** Eliminates confusion from combined `profit - expenses` figures. Neither the API nor the UI computes or renders a `netProfit` value.
- **Expected behaviour:**
  - **Profit Overview** (forest-green palette `#172820` / `#E5EDCF`) reflects **only** `DailyRecord` entries, with monetary totals and chart series restricted strictly to `accountRecoveryStatus === 'Completed'`.
  - **Expense Overview** (warm umber palette `#2D2621` / `#F3E5D8`) reflects **only** `Expense` entries grouped by `expenseDate` (with `createdAt` fallback).

### 3.6 Filtering, Search, and Sorting

- **Daily Records (`/daily`):** Free-text search (matches suburb, cleaner, account, or recovery status), Account dropdown (`All accounts`, `Cleaner Acc`, `Company Acc`, `Cash`), Status dropdown (`All statuses`, `Pending`, `Completed`), `FROM` and `TO` date pickers, and a conditional **Clear** button. Sorted descending by `entryDate` (falling back to `createdAt`).
- **Expenses (`/expenses`):** Free-text search (matches description), `FROM` and `TO` date pickers, and a conditional **Clear** button. Sorted descending by `expenseDate` (falling back to `createdAt`).
- **Date comparison:** Frontend range filtering (`isWithinDateRange()`) compares normalized `YYYY-MM-DD` strings rather than local `Date` timestamps, preventing timezone boundary mismatches.

### 3.7 Genuine Excel (`.xlsx`) Export

- **What it does:** Replaces CSV export with backend-generated Microsoft Excel (`.xlsx`) workbooks containing bold styled headers, typed Excel dates, currency-formatted numbers, dynamic formulas, and sortable `DATE_TIME_<name>.xlsx` filenames.
- **Where available:**
  - `/daily` — exports records matching the active search, account, status, and date-range filters.
  - `/expenses` — exports expenses matching the active search and date-range filters.
  - `/` (Dashboard) — exports daily records or expenses for the active `Daily`, `Weekly`, `Monthly`, or `Yearly` period.
- **Empty & error handling:** In the UI, attempting to export when zero rows match displays a descriptive error toast without issuing an unnecessary download. On the API itself, an empty match still returns a valid header-only `.xlsx` workbook.

### 3.8 Responsive Mobile Experience

- **Card-list views (`≤ 760px`):** Tables automatically switch to touch-friendly cards so users never have to scroll horizontally to inspect profit, change recovery status, or tap Edit/Delete.
- **Sticky bottom navigation (`≤ 760px`):** Fixed bottom tab bar (`Overview`, `Daily`, `Expenses`) with `env(safe-area-inset-bottom)` support alongside the existing slide-out sidebar drawer.
- **Bottom-sheet modals (`≤ 480px`):** Modals anchor to the bottom edge with rounded top corners, `92dvh` max height, slide-up animation, and safe-area padding.
- **iOS auto-zoom prevention:** Inputs, selects, search fields, and date filters switch to `font-size: 16px` below `760px`.
- **Frosted sticky topbar:** Remains pinned at the top on mobile with translucent backdrop blur.

---

## 4. Technology Stack

All versions below are taken directly from the repository's `package.json` files.

### Frontend (`client/package.json`)

| Technology | Version | Purpose | Why Used / Responsibility |
| --- | --- | --- | --- |
| **React** | `^19.0.0` | UI library | Component-based rendering using hooks (`useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`). |
| **React DOM** | `^19.0.0` | DOM renderer | Mounts the React tree into `#root` via `createRoot`. |
| **React Router DOM** | `^7.3.0` | Client-side routing | Declarative SPA routing across `/`, `/daily`, and `/expenses` with shared `Layout` outlet. |
| **Axios** | `^1.8.4` | HTTP client | Pre-configured instance (`api.js`) with `VITE_API_URL`, query params, `AbortController` signal support, and `blob` response handling for `.xlsx` downloads. |
| **Recharts** | `^2.15.1` | Data visualization | Responsive `AreaChart` and `BarChart` components with custom tooltips, gradients, and axes. |
| **Lucide React** | `^0.468.0` | Iconography | Consistent vector icons (`strokeWidth` matching editorial aesthetic) across nav, cards, tables, modals, and exports. |
| **Vite** | `^6.2.2` | Build tool & dev server | Fast ESM HMR in development and Rollup-based production bundling via `@vitejs/plugin-react` (`^4.3.4`). |

### Backend (`server/package.json`)

| Technology | Version | Purpose | Why Used / Responsibility |
| --- | --- | --- | --- |
| **Node.js** | `18+` (README requirement; ESM) | Runtime | Runs Express API using native ES Modules (`"type": "module"`). |
| **Express** | `^5.1.0` | Web framework | HTTP routing, JSON body parsing, middleware pipeline, and async error forwarding. |
| **Mongoose** | `^8.12.1` | MongoDB ODM | Defines schemas, enum/required/min validators, timestamps, CRUD helpers, and runs aggregation pipelines. |
| **ExcelJS** | `^4.4.0` | Spreadsheet generation | Produces genuine OOXML `.xlsx` workbooks with cell styles, number/date formats, frozen panes, auto-filters, and formulas. |
| **CORS** | `^2.8.5` | Cross-origin policy | Restricts API access to the configured `CLIENT_URL` origin. |
| **dotenv** | `^16.4.7` | Config loading | Loads `server/.env` into `process.env` at startup (`import 'dotenv/config'`). |
| **Morgan** | `^1.10.0` | HTTP request logger | Logs requests in `dev` format for debugging and observability. |
| **Nodemon** | `^3.1.9` | Dev dependency | Automatically restarts the Node server when source files change. |

### Database

| Technology | Role |
| --- | --- |
| **MongoDB** | Document database (local instance or MongoDB Atlas via `MONGODB_URI`) storing `DailyRecord` and `Expense` collections and executing `$facet` aggregation pipelines. |

### Styling & Design Tooling

| Technology | Version | Purpose |
| --- | --- | --- |
| **Custom CSS (`client/src/index.css`)** | — | Complete design system using CSS custom properties, Flexbox, CSS Grid, keyframe animations, and media queries. |
| **Tailwind CSS** | `^3.4.17` | Configured via `tailwind.config.js` and imported in `index.css` (`@tailwind base/components/utilities`). |
| **PostCSS & Autoprefixer** | `^8.5.3` / `^10.4.21` | Processes CSS and adds vendor prefixes automatically during Vite builds. |
| **Google Fonts** | Hosted CSS | Loads `DM Serif Display`, `Inter`, and `Manrope`. |

### Root Development Tooling (`package.json`)

| Technology | Version | Purpose |
| --- | --- | --- |
| **Concurrently** | `^9.1.2` | Runs `server` and `client` dev servers in parallel via `npm run dev`. |

> **Note:** Root `package.json` also lists `lucide-react@^1.92.0`, `react-router-dom@^7.18.7`, and `recharts@^3.11.3` as dependencies, though the Vite frontend resolves its imports from `client/node_modules` (`client/package.json` versions). See [Known Limitations](#21-known-limitations).

---

## 5. System Architecture

Shine Group follows a clean, decoupled **three-tier MERN architecture**: a React SPA presentation tier, a stateless Express REST API tier, and a MongoDB document persistence tier.

### 5.1 Overall System Architecture

```mermaid
flowchart LR
    subgraph Client["Client Tier (Browser / Vite SPA)"]
        UI["React 19 Pages - Dashboard, DailyData, Expenses"]
        Comp["Shared Components - Layout, Modal, Toast, RecoveryStatusSelect"]
        Util["Utilities - formatters.js"]
        API["Axios Client - services/api.js"]
        UI --> Comp
        UI --> Util
        UI --> API
    end

    subgraph Server["Application Tier (Node.js / Express 5)"]
        MW["Middleware - CORS, express.json, morgan"]
        Routes["Express Routers - /api/health, /dashboard, /daily, /expenses"]
        Ctrl["Controllers - dashboard, daily, expense"]
        SUtils["Server Utilities - dateUtils.js, excelExport.js"]
        Err["Central Error Handler - errorHandler.js"]
        MW --> Routes --> Ctrl
        Ctrl --> SUtils
        Ctrl -. "next(error)" .-> Err
    end

    subgraph DB["Data Tier (MongoDB)"]
        DailyCol[("DailyRecord Collection (dailyrecords)")]
        ExpCol[("Expense Collection (expenses)")]
    end

    API -- "HTTP/JSON & Binary .xlsx" --> MW
    Ctrl -- "Mongoose ODM & Aggregations" --> DailyCol
    Ctrl -- "Mongoose ODM & Aggregations" --> ExpCol
```

### 5.2 Frontend-to-Backend Request Lifecycle

```mermaid
sequenceDiagram
    actor User
    participant Page as "React Page (e.g. Dashboard.jsx)"
    participant Axios as "Axios (services/api.js)"
    participant Express as "Express App (app.js)"
    participant Ctrl as "Controller"
    participant DB as "MongoDB (Mongoose)"

    User->>Page: Selects period filter / submits form / clicks Export
    Page->>Axios: HTTP request (with params / JSON body / AbortSignal)
    Axios->>Express: Sends request to VITE_API_URL endpoint
    Express->>Express: CORS check -> express.json() -> morgan('dev')
    Express->>Ctrl: Dispatches matching route handler
    Ctrl->>Ctrl: Validates period, dates, status & picks allowed fields
    Ctrl->>DB: Runs aggregation pipeline or CRUD operation
    DB-->>Ctrl: Returns documents or facet results
    Ctrl-->>Express: Serializes JSON payload or .xlsx binary buffer
    Express-->>Axios: HTTP status + headers + body
    Axios-->>Page: Resolved response (or rejected error)
    Page->>Page: Updates React state / downloads blob / shows Toast
    Page-->>User: Re-renders UI
```

### 5.3 Database Interaction & Dual-Collection Separation Flow

```mermaid
flowchart TD
    Req["GET /api/dashboard?period=monthly&date=2026-12-29"] --> Range["getPeriodRange(period, date) - UTC [start, end) + buckets"]
    Range --> Parallel["Promise.all (2 independent pipelines)"]

    Parallel --> D1["DailyRecord.aggregate()"]
    D1 --> D2["$addFields: effectiveDate & normalizedStatus"]
    D2 --> D3["$match: effectiveDate in [start, end)"]
    D3 --> D4["$facet: counts | completedTotals | accountBreakdown | chart | recentRecords"]
    D4 --> D5["profitOverview (Completed only for money & chart)"]

    Parallel --> E1["Expense.aggregate()"]
    E1 --> E2["$addFields: effectiveDate ($ifNull expenseDate, createdAt)"]
    E2 --> E3["$match: effectiveDate in [start, end)"]
    E3 --> E4["$facet: totals | chart | recentExpenses"]
    E4 --> E5["expenseOverview (independent totals & chart)"]

    D5 --> Merge["JSON Response { period, dateRange, profitOverview, expenseOverview }"]
    E5 --> Merge
```

### 5.4 Application Module Relationships

```mermaid
flowchart TD
    App["client/src/App.jsx"] --> Layout["Layout.jsx (Sidebar + Topbar + Bottom Nav)"]
    Layout --> Dashboard["Dashboard.jsx (/)"]
    Layout --> DailyData["DailyData.jsx (/daily)"]
    Layout --> Expenses["Expenses.jsx (/expenses)"]

    Dashboard --> Recovery["RecoveryStatusSelect.jsx"]
    Dashboard --> Toast["Toast.jsx"]
    Dashboard --> ApiSvc["services/api.js"]
    Dashboard --> Formatters["utils/formatters.js"]

    DailyData --> Recovery
    DailyData --> Modal["Modal.jsx"]
    DailyData --> Toast
    DailyData --> ApiSvc
    DailyData --> Formatters

    Expenses --> Modal
    Expenses --> Toast
    Expenses --> ApiSvc
    Expenses --> Formatters
```

### Architectural Principles

- **Backend as calculation authority:** All dashboard totals, period boundaries, bucket grouping, averages, highs, and account breakdowns are computed inside MongoDB aggregations on the server.
- **Strict domain separation:** `DailyRecord` and `Expense` never reference one another and are never subtracted into a combined figure.
- **Zero-dependency bloat:** Date handling uses standard `Date.UTC` arithmetic rather than adding `moment`, `dayjs`, or `date-fns`.
- **Resilience to legacy documents:** Both aggregation pipelines and frontend accessors safely tolerate older documents lacking `entryDate`, `expenseDate`, or `accountRecoveryStatus`.

---

## 6. Complete Project Directory Structure

```text
Cleaning-Project/
├── .gitignore                          # Ignores node_modules/, dist/, .env, *.log, .DS_Store
├── package.json                        # Root scripts (install:all, dev, build, start) & concurrently
├── package-lock.json                   # Root lockfile
├── README.md                           # Full technical documentation (this file)
│
├── client/                             # Frontend React + Vite SPA
│   ├── .env.example                    # Template for VITE_API_URL
│   ├── index.html                      # HTML shell with viewport-fit=cover & theme-color
│   ├── package.json                    # Frontend dependencies and Vite scripts
│   ├── package-lock.json               # Frontend lockfile
│   ├── postcss.config.js               # PostCSS config (tailwindcss + autoprefixer)
│   ├── tailwind.config.js              # Tailwind content paths & font/colour extensions
│   ├── vercel.json                     # SPA fallback rewrite rule for Vercel hosting
│   ├── vite.config.js                  # Vite configuration with @vitejs/plugin-react
│   ├── public/
│   │   ├── shine-group-emblem.png      # Circular brand emblem used in sidebar & favicon
│   │   └── shine-group-logo.jpeg       # Alternate brand logo asset
│   └── src/
│       ├── main.jsx                    # Application entry point (StrictMode + BrowserRouter)
│       ├── App.jsx                     # Route table (/, /daily, /expenses) nested in Layout
│       ├── index.css                   # Complete design system, tokens, animations & responsive CSS
│       ├── components/
│       │   ├── Layout.jsx              # Sidebar drawer, sticky topbar, outlet, footer & mobile bottom nav
│       │   ├── Modal.jsx               # Accessible backdrop/Escape-dismissible dialog & mobile bottom sheet
│       │   ├── RecoveryStatusSelect.jsx# Inline Pending/Completed badge selector with loading spinner
│       │   └── Toast.jsx               # Auto-dismissing status notification (success / error)
│       ├── pages/
│       │   ├── Dashboard.jsx           # Period-filtered Profit Overview & Expense Overview screen
│       │   ├── DailyData.jsx           # Daily cleaning records CRUD, filters, cards & Excel export
│       │   └── Expenses.jsx            # Expense ledger CRUD, date picker, filters, cards & Excel export
│       ├── services/
│       │   └── api.js                  # Axios instance configured with VITE_API_URL
│       └── utils/
│           └── formatters.js           # Currency/date formatters, safe accessors & .xlsx blob downloader
│
└── server/                             # Backend Node.js + Express 5 + Mongoose 8 API
    ├── .env.example                    # Template for MONGODB_URI, PORT, CLIENT_URL
    ├── package.json                    # Backend dependencies (express, mongoose, exceljs, etc.)
    ├── package-lock.json               # Backend lockfile
    └── src/
        ├── server.js                   # Bootstraps dotenv, connects MongoDB, starts HTTP listener
        ├── app.js                      # Configures CORS, JSON parser, Morgan, routes & errorHandler
        ├── config/
        │   └── db.js                   # Mongoose connection helper reading MONGODB_URI
        ├── middleware/
        │   └── errorHandler.js         # Maps ValidationError/CastError to 400 and falls back to 500
        ├── models/
        │   ├── DailyRecord.js          # Schema for daily cleaning jobs & recovery status
        │   └── Expense.js              # Schema for business expenses & expenseDate
        ├── routes/
        │   ├── dashboardRoutes.js      # GET /api/dashboard
        │   ├── dailyRoutes.js          # /api/daily CRUD + GET /api/daily/export
        │   └── expenseRoutes.js        # /api/expenses CRUD + GET /api/expenses/export
        ├── controllers/
        │   ├── dashboardController.js  # Dual $facet aggregations for Profit & Expense overviews
        │   ├── dailyController.js      # Shared pipeline, CRUD handlers, validation & Excel export
        │   └── expenseController.js    # Shared pipeline, CRUD handlers, validation & Excel export
        └── utils/
            ├── dateUtils.js            # Strict YYYY-MM-DD parser, UTC period bounds & chart buckets
            └── excelExport.js          # ExcelJS workbook builders, styles, formulas & filename helper
```

---

## 7. Frontend Architecture and Implementation

### 7.1 Component Hierarchy and Responsibilities

| Component | File | Type | Props / Key State | Responsibility |
| --- | --- | --- | --- | --- |
| `App` | `src/App.jsx` | Router shell | — | Wraps `/`, `/daily`, and `/expenses` inside `<Layout />`. |
| `Layout` | `src/components/Layout.jsx` | Shell | `mobileOpen` | Renders fixed desktop sidebar, collapsible mobile drawer + scrim, sticky topbar with dynamic breadcrumb, `<Outlet />`, footer, and fixed mobile bottom tab bar. |
| `Dashboard` | `src/pages/Dashboard.jsx` | Page | `dashboard`, `period` (`"monthly"`), `loading`, `error`, `updatingStatusIds`, `exportingType`, `toast` | Fetches unified overview data, displays 4-period segmented filter, renders separate Profit & Expense sections, Recharts visualizations, inline status controls, and period Excel exports. |
| `DailyData` | `src/pages/DailyData.jsx` | Page | `records`, `loading`, `search`, `accountFilter`, `statusFilter`, `fromDate`, `toDate`, `modalOpen`, `editing`, `form`, `saving`, `exporting`, `updatingStatusIds`, `deleteTarget`, `toast` | Manages full CRUD for daily records, client-side filtering/sorting, Completed-only summary tiles, inline status toggling, desktop table / mobile card views, and filtered Excel export. |
| `Expenses` | `src/pages/Expenses.jsx` | Page | `expenses`, `loading`, `search`, `fromDate`, `toDate`, `modalOpen`, `editing`, `form`, `saving`, `exporting`, `deleteTarget`, `toast` | Manages full CRUD for expenses with explicit Expense Date picker, legacy date handling, client-side filtering/sorting, summary cards, desktop table / mobile card views, and filtered Excel export. |
| `Modal` | `src/components/Modal.jsx` | Reusable | `open`, `title`, `subtitle`, `onClose`, `children`, `size` (`"sm"` \| `"md"`) | Locks body scroll while open, closes on backdrop click or `Escape`, uses `role="dialog"` and `aria-modal="true"`. |
| `RecoveryStatusSelect` | `src/components/RecoveryStatusSelect.jsx` | Reusable | `status`, `onChange`, `disabled`, `recordLabel` | Pill-styled inline `<select>` switching between `Pending` and `Completed` with spinner during active API call. |
| `Toast` | `src/components/Toast.jsx` | Reusable | `message`, `type` (`"success"` \| `"error"`), `onClose` | Auto-dismisses after `3200ms`; uses `role="status"` with manual dismiss button. |

### 7.2 Routing Table

| Path | Component | Breadcrumb Label | Notes |
| --- | --- | --- | --- |
| `/` | `Dashboard` | `WORKSPACE / OVERVIEW` | Default landing route (`index`/`end`). |
| `/daily` | `DailyData` | `WORKSPACE / DAILY RECORDS` | Daily cleaning jobs ledger. |
| `/expenses` | `Expenses` | `WORKSPACE / EXPENSES` | Business expense ledger. |

There are **no protected routes** or authentication guards in the current codebase. Production SPA routing relies on `client/vercel.json` rewriting all paths to `/index.html`.

### 7.3 State Management Strategy

The application intentionally avoids Redux or React Context because each route owns independent server-derived data:

- **Local page state (`useState`):** Stores fetched lists, form inputs, active filters, modal visibility, delete targets, loading flags, and toast messages.
- **Derived state (`useMemo`):** On `DailyData` and `Expenses`, filtered/sorted lists and summary tile totals are derived directly from raw `records`/`expenses` plus active filter values without duplicating state.
- **In-flight mutation tracking (`Set`):** Both `Dashboard` and `DailyData` store currently updating record IDs in `updatingStatusIds` so individual inline selectors show a spinner without locking unrelated rows.
- **Race-condition safety (`useRef` + `AbortController`):** `Dashboard.jsx` stores the active `AbortController` in `abortRef` and aborts any superseded `/api/dashboard` call on period change or component unmount.

### 7.4 API Integration (`client/src/services/api.js`)

```js
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

export default api;
```

- **Response unwrapping:** `unwrap(response)` safely extracts `response?.data?.data ?? response?.data ?? response ?? {}`.
- **Loading & error states:** Every page tracks `loading` (disabling buttons / spinning refresh icons / showing loading copy). `Dashboard` displays inline error alerts (`.inline-alert`), while `DailyData` and `Expenses` surface errors via `Toast` (`type="error"`).
- **Binary Excel downloads:** `downloadExcelFile()` sets `responseType: "blob"`, creates a temporary object URL via `URL.createObjectURL()`, triggers a programmatic `<a download>` click, removes the element, and revokes the URL. If the server returns a JSON error payload inside a `Blob`, it decodes and parses the error message cleanly.
- **Refresh behaviour:**
  - `Dashboard` re-fetches from the server after inline recovery status changes, on period switch, and via the **Refresh overview** button.
  - `DailyData` reloads the list after Create, Update (via modal), and Delete; inline status updates merge the returned record directly into state to avoid an unnecessary round-trip.
  - `Expenses` reloads the list after Create, Update, and Delete.

---

## 8. UI/UX and Design System Documentation

### 8.1 Design Philosophy

Shine Group uses an **editorial, high-clarity financial ledger aesthetic** rather than a generic blue SaaS template. Key principles:

- **Warm, low-glare surfaces:** Paper-cream canvas (`#F3F1E9`) paired with crisp white cards (`#FFFFFF`) and hairline warm borders (`#E8E8DF`) reduces eye strain during extended ledger work.
- **Instant metric separation through colour:** Profit uses deep **forest green** (`#172820`) with muted **sage** (`#D7E7A4` / `#E5EDCF`). Expenses use deep **warm umber** (`#2D2621`) with soft **sand/terracotta** (`#F3E5D8` / `#9A5B37`). Users can tell which ledger they are looking at peripherally.
- **Calm visual hierarchy:** Editorial serif headlines (`DM Serif Display`) create section rhythm, while tabular-friendly sans-serif numerals (`Manrope`) anchor financial figures.
- **Progressive mobile density:** Full multi-column tables on wide screens transform into clean, scannable cards on phones.

### 8.2 Layout Structure

- **Desktop (`> 1100px`):** Fixed `248px` dark forest sidebar on the left + main content column (`margin-left: 248px`) with a `65px` topbar, centered `max-width: 1440px` workspace (`padding: 43px 5.2% 55px`), and footer.
- **Laptop / Compact Desktop (`761px – 1100px`):** Sidebar narrows to `220px`; 4-column metric grid shifts to 2 columns; filter bar wraps cleanly with full-width search bar.
- **Mobile (`≤ 760px`):** Sidebar slides off-canvas (opened via hamburger button into a `min(82vw, 286px)` drawer with backdrop scrim); a sticky `56px` frosted topbar sits above; a fixed 3-tab bottom navigation bar anchors primary navigation; desktop tables switch to `.mobile-card-list`.
- **Small Mobile (`≤ 480px`):** Compact spacing, full-width primary CTA buttons, stacked card footers, and native bottom-sheet modals.

### 8.3 Colour System

All colours are sourced directly from `client/src/index.css`:

#### Core & Neutrals

| Token / Role | HEX / Value | Usage |
| --- | --- | --- |
| `--forest` (Primary) | `#172820` | Sidebar background, primary buttons, Profit hero card, headings, selected period button |
| `--paper` (Canvas) | `#F3F1E9` | Application page background |
| `--sage` (Accent) | `#D7E7A4` | Active sidebar link, hero diamond glyph, avatar background, toast success icon |
| `--ink` (Primary Text) | `#252823` | Global body text |
| `--muted` (Secondary Text) | `#858A7F` | Eyebrow labels, metadata, inactive icons, table headers |
| `--line` (Border) | `#E7E7DE` | Card borders, tooltip borders |
| `--white` (Surface) | `#FFFFFF` | Surface cards, table backgrounds, secondary buttons, mobile bottom nav |
| Table hover / input fill | `#FBFBF8` / `#FCFCF9` | Subtle surface tint on hover rows, mobile cards, and form inputs |
| Divider hairline | `#EFEFE8` / `#F0F0EA` | Row separators and filter bar dividers |
| Light sage surface | `#E5EDCF` | Sage KPI tiles, completed status badge, active mobile bottom-nav pill |

#### Profit vs. Expense Semantic Colours

| Role | HEX | Usage |
| --- | --- | --- |
| Profit Chart Stroke / Daily Bar | `#526B45` | Profit activity line and daily bar |
| Profit Area Gradient | `#91A77D` (30% → 2%) | Area chart fill under profit curve |
| Profit Section Badge | `#E5EDCF` bg / `#2E4A30` text | Independent profit pill |
| Expense Hero Surface | `#2D2621` | Expense Overview hero card (also Excel Expenses header) |
| Expense Warm Surface | `#F7EFE7` bg / `#ECDDD0` border | Highest Expense card |
| Expense Icon / Badge | `#F6ECE3` bg / `#7C4A28` text | Expense metric icons and section badge |
| Expense Bar Chart Fill | `#9A5B37` | Expense Activity bar chart |
| Expense Hero Accent | `#D8C5B0` / `#E4C3A3` | Eyebrow and symbol inside Expense hero |

#### Status & Feedback Colours

| Status / Role | Background | Text / Indicator |
| --- | --- | --- |
| **Completed** | `#E5EDCF` | `#29462B` text / `#3D6B40` dot |
| **Pending** | `#FEF3D6` | `#8A5A10` text / `#C28216` dot |
| **Excluded Hint** | transparent | `#A67924` text, `#9A9E94` dimmed amount |
| **Danger / Error** | `#A8443D` (btn) / `#7F332F` (toast) / `#F9EDEA` (alert) | `#FFFFFF` / `#99473F` |
| **Online Status Dot** | `#829A6E` | `#E4EBDD` halo ring |

### 8.4 Typography

Three Google Fonts are loaded at the top of `client/src/index.css`:

| Font Family | Weights | Usage |
| --- | --- | --- |
| **`DM Serif Display`** | 400 (regular & italic) | Hero page titles (`48px` desktop, `34px` small mobile), section headings (`28px` / `22px`), modal titles (`25px`), sidebar quote (`16px`). |
| **`Manrope`** | 400–800 | Brand lockup wordmark, hero monetary values (`52px` desktop, `34px` mobile), KPI card figures (`22px`–`23px`), mobile card amounts (`15px`), avatar initials. |
| **`Inter`** | 400–700 | Body text, form inputs, labels, tables, buttons, uppercase tracked eyebrows (`9px`, `letter-spacing: 0.16em`), pills, and footers. |

### 8.5 Spacing, Sizing, Radii & Elevation

- **Vertical rhythm:** `.page-stack` gap is `23px` on desktop, `16px` on mobile.
- **Grid gutters:** `12px`–`13px` between KPI/content cards (`8px`–`10px` on mobile).
- **Border radii:** Hero panels & modals `15px`; surface cards & period toolbar `13px`; KPI tiles & mobile cards `11px`–`12px`; buttons & sidebar links `8px`–`9px`; inputs `7px`; status badges, range pills, and avatars `999px` / `50%`; mobile bottom-sheet modal top corners `20px 20px 0 0`.
- **Elevation:** Flat bordered cards on desktop (`1px solid #E8E8DF`); soft shadow on active segmented buttons (`0 1px 3px #17282012`), elevated period selection (`0 2px 6px rgba(23,40,32,.18)`), modals (`0 24px 80px #101D1640`), toasts (`0 10px 35px #17282030`), and mobile bottom nav (`0 -6px 24px rgba(23,40,32,.07)`).

### 8.6 Component Design Inventory

- **Buttons:** Primary (`.button-primary`, forest fill with subtle hover lift), Secondary (`.button-secondary`, white surface with hairline border), Danger (`.button-danger`, muted crimson `#A8443D`). Desktop height `41px`; mobile primary CTAs `44px`–`46px`.
- **Form Inputs & Selects:** `42px` desktop (`46px` mobile), `16px` font on mobile to stop iOS zoom, sage focus ring (`box-shadow: 0 0 0 3px #8FA17F20`).
- **Time Period Control:** Segmented pill bar with 4 equal-width columns on mobile (`40px` tap height), filled forest active pill.
- **Data Tables & Mobile Cards:** Hairline-bordered tables (`white-space: nowrap` inside `.table-scroll`) automatically swapped for stacked `.mobile-record-card` elements at `≤ 760px`.
- **Status Selector (`RecoveryStatusSelect`):** Inline badge-shaped `<select>` using `appearance: none`, custom chevron icon, hover border highlight, focus ring, and animated `Loader2` spinner when disabled.
- **Date Pickers:** Native HTML `<input type="date">` wrapped inside styled `.date-filter` / `.field-group` containers.
- **Modals:** Centered backdrop-blur (`4px`) dialog on desktop (`410px` `sm` / `500px` `md`) transforming into a slide-up bottom sheet on `≤ 480px`.
- **Empty, Loading & Error States:** Dedicated `.empty-state` and `.empty-chart` containers with contextual links (`/daily`, `/expenses`), spinning `RefreshCw` / `Loader2` icons, disabled submit buttons (`Saving…`, `Exporting…`), `.inline-alert` banner on Dashboard errors, and auto-dismissing `Toast` notifications.

### 8.7 Responsive Breakpoints

| Breakpoint | Key Changes |
| --- | --- |
| **`> 1100px` (Desktop)** | `248px` fixed sidebar, 4-col profit metrics, 3-col expense metrics, `1.65fr : 1fr` content grid, full tables, centered modals. |
| **`≤ 1100px` (Tablet Landscape / Small Laptop)** | `220px` sidebar, 2-col metric grid, wrapping filter bar with full-width search bar. |
| **`≤ 760px` (Tablet Portrait / Large Mobile)** | Off-canvas sidebar drawer + scrim, sticky frosted topbar, fixed bottom 3-tab nav, 1-col content grid, 2-col summary grids (last item spans 2), **tables swap to card lists**, 2-col filter grid, `16px` zoom-free inputs, toast lifted above bottom nav. |
| **`≤ 480px` (Small Phone / 320px–480px)** | Hides topbar status tag, tighter card paddings/font sizes, 1-col form grids, **bottom-sheet modals**, full-width modal action buttons (`46px` height), `34px` page title. |

### 8.8 Accessibility

Verified practices present in the current codebase:

- Semantic HTML landmarks (`<aside>`, `<nav>`, `<main>`, `<header>`, `<footer>`, `<section>`, `<article>`, `<table>`).
- ARIA labeling: `role="dialog"`, `aria-modal="true"`, `aria-labelledby="modal-title"` on modals; `role="status"` on toasts; `role="group"` and `aria-pressed` on time-period buttons; `role="list"` / `role="listitem"` on mobile cards; explicit `aria-label` attributes on icon buttons, selects, date inputs, and mobile nav bars.
- Explicit `<label htmlFor="...">` bindings in both Expense and Daily Record modal forms.
- Keyboard support: `Escape` closes modals; native `<select>` supports keyboard navigation on inline recovery status changes; visible focus ring on `.status-select-wrap:focus-within` and focused form inputs.

> Note: Screen-reader live regions for table loading transitions, focus trapping inside open modals, and WCAG automated contrast testing are **not** currently implemented.

---

## 9. Backend Architecture

### 9.1 Initialization Flow (`server/src/server.js`)

1. Loads `.env` variables via `import 'dotenv/config'`.
2. Reads `PORT` (defaults to `5000`).
3. Calls `connectDB()` (`server/src/config/db.js`), which verifies `process.env.MONGODB_URI` is present and awaits `mongoose.connect(uri)`.
4. Starts the Express HTTP listener **only after** MongoDB connects. If connection fails, logs the error message and exits with status `1`.

### 9.2 Express Middleware & Route Registration Order (`server/src/app.js`)

1. **`cors({ origin: clientOrigin })`** — Strips trailing slashes from `process.env.CLIENT_URL` (default `http://localhost:5173`).
2. **`express.json()`** — Parses JSON request bodies.
3. **`morgan('dev')`** — Logs concise coloured HTTP request summaries to stdout.
4. **`GET /api/health`** — Lightweight liveness check returning `{ status: 'ok' }`.
5. **`/api/daily`** — `dailyRoutes.js` (`GET /export` registered **before** `/:id` routes).
6. **`/api/expenses`** — `expenseRoutes.js` (`GET /export` registered **before** `/:id` routes).
7. **`/api/dashboard`** — `dashboardRoutes.js`.
8. **`errorHandler`** — Terminal 4-argument Express error middleware.

### 9.3 Error Handling (`server/src/middleware/errorHandler.js`)

- `err.name === 'ValidationError'` → HTTP `400` with concatenated Mongoose error messages.
- `err.name === 'CastError'` → HTTP `400` with `{ "message": "Invalid record ID" }`.
- All other errors → logged via `console.error(err)` and returned with `err.status || 500` and `{ "message": err.message || "Server error" }`.

---

## 10. Database Design and MongoDB Schema Documentation

### 10.1 Entity Relationship Diagram

```mermaid
erDiagram
    DAILY_RECORD {
        ObjectId _id PK
        String suburbName "required, trimmed"
        String cleanerName "required, trimmed"
        Number cleanerAmount "required, min: 0"
        String account "required, enum: Cleaner Acc | Company Acc | Cash"
        String accountRecoveryStatus "required, enum: Pending | Completed, default: Pending"
        Number profit "required"
        Date entryDate "required, default: now"
        Date createdAt "auto timestamp"
        Date updatedAt "auto timestamp"
    }

    EXPENSE {
        ObjectId _id PK
        String description "required, trimmed"
        Number amount "required, min: 0"
        Date expenseDate "required, default: now"
        Date createdAt "auto timestamp"
        Date updatedAt "auto timestamp"
    }
```

> **Design Note:** `DAILY_RECORD` and `EXPENSE` are intentionally **unlinked independent collections** with no foreign-key references. This enforces the business requirement that profit and expenses are stored, queried, and reported separately.

### 10.2 `DailyRecord` Schema (`server/src/models/DailyRecord.js`)

- **Collection:** `dailyrecords` (Mongoose default pluralization)
- **Timestamps:** Enabled (`createdAt`, `updatedAt`)
- **Explicit Indexes:** None defined beyond default `_id`

| Field | Type | Required | Default | Validation / Constraints | Notes |
| --- | --- | --- | --- | --- | --- |
| `_id` | `ObjectId` | Auto | MongoDB generated | Primary key | — |
| `suburbName` | `String` | Yes | — | `trim: true` | Location/suburb of cleaning job |
| `cleanerName` | `String` | Yes | — | `trim: true` | Assigned cleaner |
| `cleanerAmount` | `Number` | Yes | — | `min: 0` | Payment allocated to cleaner |
| `account` | `String` | Yes | — | `enum: ['Cleaner Acc', 'Company Acc', 'Cash']` | Payment channel (separate from recovery status) |
| `accountRecoveryStatus` | `String` | Yes | `'Pending'` | `enum: ['Pending', 'Completed']` | Gates profit/cleaner-amount inclusion |
| `profit` | `Number` | Yes | — | Finite number (negatives allowed) | Business profit for the job |
| `entryDate` | `Date` | Yes | `() => new Date()` | Valid `Date` | Transaction date (controller defaults to UTC midnight) |
| `createdAt` | `Date` | Auto | Mongoose | — | Fallback when legacy `entryDate` is missing |
| `updatedAt` | `Date` | Auto | Mongoose | — | Last update timestamp |

### 10.3 `Expense` Schema (`server/src/models/Expense.js`)

- **Collection:** `expenses` (Mongoose default pluralization)
- **Timestamps:** Enabled (`createdAt`, `updatedAt`)
- **Explicit Indexes:** None defined beyond default `_id`

| Field | Type | Required | Default | Validation / Constraints | Notes |
| --- | --- | --- | --- | --- | --- |
| `_id` | `ObjectId` | Auto | MongoDB generated | Primary key | — |
| `description` | `String` | Yes | — | `trim: true` | What the expense was for |
| `amount` | `Number` | Yes | — | `min: 0` | Expense cost in USD |
| `expenseDate` | `Date` | Yes | `() => new Date()` | Valid `Date` | Actual date the expense occurred |
| `createdAt` | `Date` | Auto | Mongoose | — | Fallback when legacy `expenseDate` is missing |
| `updatedAt` | `Date` | Auto | Mongoose | — | Last update timestamp |

---

## 11. Complete API Documentation

Base URL (local): `http://localhost:5000/api`  
Authentication: **None** (no auth middleware is implemented on any endpoint).

### Endpoint Summary

| Module | Method | Path | Controller / Handler | Purpose |
| --- | --- | --- | --- | --- |
| Health | `GET` | `/api/health` | Inline in `app.js` | API liveness check |
| Dashboard | `GET` | `/api/dashboard` | `getDashboard` | Aggregated Profit & Expense overviews by period |
| Daily Records | `GET` | `/api/daily` | `listDaily` | List/filter daily cleaning records |
| Daily Records | `GET` | `/api/daily/export` | `exportDaily` | Export filtered daily records as `.xlsx` |
| Daily Records | `POST` | `/api/daily` | `createDaily` | Create a daily cleaning record |
| Daily Records | `PUT` | `/api/daily/:id` | `updateDaily` | Partially or fully update a daily record |
| Daily Records | `DELETE` | `/api/daily/:id` | `deleteDaily` | Delete a daily record |
| Expenses | `GET` | `/api/expenses` | `listExpenses` | List/filter expense records |
| Expenses | `GET` | `/api/expenses/export` | `exportExpenses` | Export filtered expenses as `.xlsx` |
| Expenses | `POST` | `/api/expenses` | `createExpense` | Create an expense record |
| Expenses | `PUT` | `/api/expenses/:id` | `updateExpense` | Partially or fully update an expense |
| Expenses | `DELETE` | `/api/expenses/:id` | `deleteExpense` | Delete an expense record |

---

### 11.1 Health Check

#### `GET /api/health`

- **Purpose:** Verifies that the Express server is running and accepting HTTP requests.
- **Handler:** Inline route in `server/src/app.js`.
- **Parameters / Body:** None.
- **Successful Response (`200 OK`):**

```json
{
  "status": "ok"
}
```

- **Internal Execution Flow:** Runs `cors` → `express.json` → `morgan` → responds immediately without touching MongoDB.

---

### 11.2 Dashboard

#### `GET /api/dashboard`

- **Purpose:** Returns separate period-scoped **Profit Overview** and **Expense Overview** analytics, chart time-series, account breakdown, and latest 5 records from each collection in a single request.
- **Controller:** `getDashboard` (`server/src/controllers/dashboardController.js`).
- **Query Parameters:**

| Parameter | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `period` | `string` | No | `"monthly"` | One of `daily`, `weekly`, `monthly`, `yearly` (case-insensitive). |
| `date` | `string` | No | Server UTC today | Reference calendar date (`YYYY-MM-DD`). Invalid values fall back safely to server UTC today. |

- **Successful Response (`200 OK`):**

```json
{
  "period": "monthly",
  "dateRange": {
    "label": "This Month",
    "rangeText": "Dec 2026",
    "start": "2026-12-01T00:00:00.000Z",
    "end": "2027-01-01T00:00:00.000Z"
  },
  "profitOverview": {
    "totalProfit": 150,
    "totalCleanerAmount": 80,
    "totalRecords": 2,
    "completedRecords": 1,
    "pendingRecords": 1,
    "accountBreakdown": [
      {
        "account": "Cash",
        "profit": 150,
        "cleanerAmount": 80,
        "count": 1
      }
    ],
    "chart": [
      { "key": "2026-12-01", "label": "1", "fullLabel": "1 Dec 2026", "profit": 0, "count": 0 },
      { "key": "2026-12-29", "label": "29", "fullLabel": "29 Dec 2026", "profit": 150, "count": 1 }
    ],
    "recentRecords": [
      {
        "_id": "677100000000000000000001",
        "suburbName": "Richmond",
        "cleanerName": "Alex",
        "cleanerAmount": 80,
        "account": "Cash",
        "accountRecoveryStatus": "Completed",
        "profit": 150,
        "entryDate": "2026-12-29T00:00:00.000Z",
        "createdAt": "2026-12-29T02:00:00.000Z"
      }
    ]
  },
  "expenseOverview": {
    "totalExpenses": 80,
    "expenseCount": 2,
    "averageExpense": 40,
    "highestExpense": 50,
    "chart": [
      { "key": "2026-12-01", "label": "1", "fullLabel": "1 Dec 2026", "amount": 0, "count": 0 },
      { "key": "2026-12-29", "label": "29", "fullLabel": "29 Dec 2026", "amount": 30, "count": 1 }
    ],
    "recentExpenses": [
      {
        "_id": "677100000000000000000010",
        "description": "Mop and detergent",
        "amount": 30,
        "expenseDate": "2026-12-29T00:00:00.000Z",
        "createdAt": "2026-12-29T03:00:00.000Z"
      }
    ]
  }
}
```

- **Note:** `chart` arrays are fully zero-filled (1 item for `daily`, 7 for `weekly`, 28–31 for `monthly`, 12 for `yearly`). There is **no `netProfit` field**.
- **Error Response (`400 Bad Request`):**

```json
{
  "message": "Invalid period. Use one of: daily, weekly, monthly, yearly."
}
```

- **Internal Execution Flow:**
  1. `dashboardRoutes` matches `GET /`.
  2. Standard middleware executes.
  3. `getDashboard` calls `getPeriodRange(req.query.period || 'monthly', req.query.date)`.
  4. Executes `DailyRecord.aggregate(...)` and `Expense.aggregate(...)` concurrently via `Promise.all`.
  5. Daily pipeline normalizes `effectiveDate` and `normalizedStatus`, filters `[start, end)`, and runs `$facet` (`counts`, `completedTotals`, `accountBreakdown`, `chart`, `recentRecords`).
  6. Expense pipeline normalizes `effectiveDate`, filters `[start, end)`, and runs `$facet` (`totals`, `chart`, `recentExpenses`).
  7. Maps sparse aggregation rows onto zero-filled `buckets`, rounds monetary totals to 2 decimals (`roundMoney`), and returns JSON.

---

### 11.3 Daily Records

#### `GET /api/daily`

- **Purpose:** Lists daily cleaning records sorted descending by `effectiveDate`, then `createdAt`.
- **Controller:** `listDaily` (`server/src/controllers/dailyController.js`).
- **Query Parameters (all optional):**

| Parameter | Type | Description |
| --- | --- | --- |
| `search` | `string` | Case-insensitive regex match across `suburbName`, `cleanerName`, `account`, and normalized recovery status. Special regex characters are escaped. |
| `account` | `string` | Filters to `Cleaner Acc`, `Company Acc`, or `Cash`. Values `"all"` or unrecognized values are ignored. |
| `status` | `string` | `"Completed"` or `"Pending"` (matches normalized status so legacy records lacking the field match `"Pending"`). |
| `period` | `string` | `daily`, `weekly`, `monthly`, or `yearly`. Takes precedence over `fromDate`/`toDate` and `date`. |
| `refDate` | `string` | Reference `YYYY-MM-DD` date used when `period` is supplied. |
| `fromDate` | `string` | Inclusive start date (`YYYY-MM-DD`). Takes precedence over `date`. |
| `toDate` | `string` | Inclusive end date (`YYYY-MM-DD`; converted to exclusive next UTC midnight). |
| `date` | `string` | Single day filter (`YYYY-MM-DD`) when neither `period` nor `fromDate`/`toDate` is provided. |

- **Successful Response (`200 OK`):** JSON array of normalized `DailyRecord` objects.

```json
[
  {
    "_id": "677100000000000000000001",
    "suburbName": "Richmond",
    "cleanerName": "Alex",
    "cleanerAmount": 80,
    "account": "Cash",
    "accountRecoveryStatus": "Completed",
    "profit": 150,
    "entryDate": "2026-12-29T00:00:00.000Z",
    "createdAt": "2026-12-29T02:00:00.000Z",
    "updatedAt": "2026-12-29T02:00:00.000Z"
  }
]
```

- **Error Response (`400 Bad Request`):** Invalid `period` value returns `{ "message": "Invalid period. Use one of: daily, weekly, monthly, yearly." }`.
- **Internal Execution Flow:** `buildDailyPipeline(req.query)` builds `$addFields` → `$match` → `$sort` → `$project`, runs `DailyRecord.aggregate(pipeline)`, and returns the array.

---

#### `GET /api/daily/export`

- **Purpose:** Generates and downloads a formatted Microsoft Excel (`.xlsx`) workbook containing daily records matching the supplied filters.
- **Controller:** `exportDaily` (`server/src/controllers/dailyController.js`).
- **Query Parameters:** Identical to `GET /api/daily`.
- **Successful Response (`200 OK`):** Binary OOXML `.xlsx` buffer.
  - `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
  - `Content-Disposition: attachment; filename="YYYY-MM-DD_HH-mm-ss_Shine_Daily_Ledger[_Period].xlsx"`
  - `Content-Length: <byteLength>`
- **Error Response (`400 Bad Request`):** Invalid `period` value.
- **Internal Execution Flow:** Reuses `buildDailyPipeline(req.query)` → executes `DailyRecord.aggregate()` → calls `buildDailyRecordsWorkbook(records)` → generates filename with `buildExportFilename()` → streams buffer via `sendWorkbook()`.

---

#### `POST /api/daily`

- **Purpose:** Creates a new daily cleaning record.
- **Controller:** `createDaily` (`server/src/controllers/dailyController.js`).
- **Headers:** `Content-Type: application/json`.
- **Request Body:**

| Field | Type | Required | Default | Constraints |
| --- | --- | --- | --- | --- |
| `suburbName` | `string` | Yes | — | Trimmed non-empty string |
| `cleanerName` | `string` | Yes | — | Trimmed non-empty string |
| `cleanerAmount` | `number` | Yes | — | `>= 0` |
| `account` | `string` | Yes | — | `'Cleaner Acc'`, `'Company Acc'`, or `'Cash'` |
| `profit` | `number` | Yes | — | Finite number |
| `accountRecoveryStatus` | `string` | No | `'Pending'` | `'Pending'` or `'Completed'` |
| `entryDate` | `string` | No | UTC today midnight | Valid `YYYY-MM-DD` or ISO date string |

```json
{
  "suburbName": "Richmond",
  "cleanerName": "Alex",
  "cleanerAmount": 80,
  "account": "Company Acc",
  "accountRecoveryStatus": "Pending",
  "profit": 150,
  "entryDate": "2026-12-29"
}
```

- **Successful Response (`201 Created`):**

```json
{
  "_id": "677100000000000000000001",
  "suburbName": "Richmond",
  "cleanerName": "Alex",
  "cleanerAmount": 80,
  "account": "Company Acc",
  "accountRecoveryStatus": "Pending",
  "profit": 150,
  "entryDate": "2026-12-29T00:00:00.000Z",
  "createdAt": "2026-12-29T02:00:00.000Z",
  "updatedAt": "2026-12-29T02:00:00.000Z",
  "__v": 0
}
```

- **Error Responses (`400 Bad Request`):** `{ "message": "Invalid entry date." }`, `{ "message": "Account recovery status must be Pending or Completed." }`, or Mongoose `ValidationError` message.
- **Internal Execution Flow:** Destructures allowlisted fields → validates `entryDate` via `parseInputDate()` → normalizes/validates `accountRecoveryStatus` → calls `DailyRecord.create()` → runs `normalizeRecord()` → returns `201`.

---

#### `PUT /api/daily/:id`

- **Purpose:** Updates an existing daily record (supports full updates from the Edit modal and partial updates such as `{ "accountRecoveryStatus": "Completed" }` from the inline selector).
- **Controller:** `updateDaily` (`server/src/controllers/dailyController.js`).
- **Path Parameter:** `id` — MongoDB `ObjectId`.
- **Headers:** `Content-Type: application/json`.
- **Request Body:** Any subset of `suburbName`, `cleanerName`, `cleanerAmount`, `account`, `profit`, `entryDate`, `accountRecoveryStatus`.

```json
{
  "accountRecoveryStatus": "Completed"
}
```

- **Successful Response (`200 OK`):** Updated normalized `DailyRecord` JSON object.
- **Error Responses:**
  - `400 Bad Request`: Invalid ObjectId (`"Invalid record ID"`), empty/invalid `entryDate`, invalid `accountRecoveryStatus`, or Mongoose validation failure.
  - `404 Not Found`: `{ "message": "Record not found" }`.
- **Internal Execution Flow:** Builds `updates` object strictly from defined keys → validates `entryDate` and `accountRecoveryStatus` if provided → executes `DailyRecord.findByIdAndUpdate(id, updates, { new: true, runValidators: true })` → returns `404` if missing, otherwise `200` with `normalizeRecord(record)`.

---

#### `DELETE /api/daily/:id`

- **Purpose:** Permanently deletes a daily record by ID.
- **Controller:** `deleteDaily` (`server/src/controllers/dailyController.js`).
- **Path Parameter:** `id` — MongoDB `ObjectId`.
- **Successful Response:** `204 No Content` (empty body).
- **Error Responses:** `400` (`"Invalid record ID"`), `404` (`"Record not found"`).
- **Internal Execution Flow:** Calls `DailyRecord.findByIdAndDelete(req.params.id)` → returns `404` if null, else `res.status(204).end()`.

---

### 11.4 Expenses

#### `GET /api/expenses`

- **Purpose:** Lists expense records sorted descending by effective date (`expenseDate`, falling back to `createdAt`), then `createdAt`.
- **Controller:** `listExpenses` (`server/src/controllers/expenseController.js`).
- **Query Parameters (all optional):**

| Parameter | Type | Description |
| --- | --- | --- |
| `search` | `string` | Case-insensitive regex match on `description` (special regex chars escaped). |
| `period` | `string` | `daily`, `weekly`, `monthly`, or `yearly`. |
| `refDate` | `string` | Reference `YYYY-MM-DD` date for `period`. |
| `fromDate` | `string` | Inclusive start date (`YYYY-MM-DD`). |
| `toDate` | `string` | Inclusive end date (`YYYY-MM-DD`; converted to exclusive next UTC midnight). |
| `date` | `string` | Single day filter (`YYYY-MM-DD`). |

- **Successful Response (`200 OK`):** JSON array of expenses (`expenseDate` is `null` if a legacy record lacked one).

```json
[
  {
    "_id": "677100000000000000000010",
    "description": "Detergent pack",
    "amount": 42.75,
    "expenseDate": "2026-12-29T00:00:00.000Z",
    "createdAt": "2026-12-29T03:00:00.000Z",
    "updatedAt": "2026-12-29T03:00:00.000Z"
  }
]
```

- **Error Response (`400 Bad Request`):** Invalid `period` value.
- **Internal Execution Flow:** Calls `buildExpensePipeline(req.query)` → runs `Expense.aggregate()` → returns JSON array.

---

#### `GET /api/expenses/export`

- **Purpose:** Generates and downloads a formatted Microsoft Excel (`.xlsx`) workbook of filtered expenses.
- **Controller:** `exportExpenses` (`server/src/controllers/expenseController.js`).
- **Query Parameters:** Identical to `GET /api/expenses`.
- **Successful Response (`200 OK`):** Binary OOXML `.xlsx` buffer.
  - `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
  - `Content-Disposition: attachment; filename="YYYY-MM-DD_HH-mm-ss_Shine_Expense_Log[_Period].xlsx"`
  - `Content-Length: <byteLength>`
- **Error Response (`400 Bad Request`):** Invalid `period` value.
- **Internal Execution Flow:** Reuses `buildExpensePipeline()` → `Expense.aggregate()` → `buildExpensesWorkbook()` → `sendWorkbook()`.

---

#### `POST /api/expenses`

- **Purpose:** Creates a new expense entry with an explicit transaction date.
- **Controller:** `createExpense` (`server/src/controllers/expenseController.js`).
- **Headers:** `Content-Type: application/json`.
- **Request Body:**

| Field | Type | Required | Default | Constraints |
| --- | --- | --- | --- | --- |
| `description` | `string` | Yes | — | Trimmed non-empty string |
| `amount` | `number` | Yes | — | `>= 0` |
| `expenseDate` | `string` | No | UTC today midnight | Valid `YYYY-MM-DD` or ISO date string |

```json
{
  "description": "Detergent pack",
  "amount": 42.75,
  "expenseDate": "2026-12-29"
}
```

- **Successful Response (`201 Created`):**

```json
{
  "_id": "677100000000000000000010",
  "description": "Detergent pack",
  "amount": 42.75,
  "expenseDate": "2026-12-29T00:00:00.000Z",
  "createdAt": "2026-12-29T03:00:00.000Z",
  "updatedAt": "2026-12-29T03:00:00.000Z",
  "__v": 0
}
```

- **Error Response (`400 Bad Request`):** `{ "message": "Invalid expense date." }` or Mongoose validation message.
- **Internal Execution Flow:** Picks allowlisted fields → validates `expenseDate` via `parseInputDate()` → calls `Expense.create()` → returns `201`.

---

#### `PUT /api/expenses/:id`

- **Purpose:** Updates an existing expense's description, amount, and/or expense date.
- **Controller:** `updateExpense` (`server/src/controllers/expenseController.js`).
- **Path Parameter:** `id` — MongoDB `ObjectId`.
- **Request Body:** Any subset of `description`, `amount`, `expenseDate`.

```json
{
  "description": "Detergent pack (bulk)",
  "amount": 65,
  "expenseDate": "2026-12-28"
}
```

- **Successful Response (`200 OK`):** Updated `Expense` JSON object.
- **Error Responses:**
  - `400 Bad Request`: Invalid ID, `expenseDate` set to `null`/`""`, invalid date format, or schema validation failure.
  - `404 Not Found`: `{ "message": "Record not found" }`.
- **Internal Execution Flow:** Builds `updates` strictly from defined keys → validates `expenseDate` if present → runs `Expense.findByIdAndUpdate(id, updates, { new: true, runValidators: true })` → returns `404` or `200`.

---

#### `DELETE /api/expenses/:id`

- **Purpose:** Permanently deletes an expense record by ID.
- **Controller:** `deleteExpense` (`server/src/controllers/expenseController.js`).
- **Path Parameter:** `id` — MongoDB `ObjectId`.
- **Successful Response:** `204 No Content`.
- **Error Responses:** `400` (`"Invalid record ID"`), `404` (`"Record not found"`).

---

## 12. Business Logic and Calculation Engine

### 12.1 Profit and Expense Separation

Shine Group **does not** calculate `Profit - Expenses` anywhere in the codebase. Every monetary figure belongs strictly to either the **DailyRecord (Profit)** domain or the **Expense** domain.

### 12.2 Daily Record Storage & Effective Date Resolution

For each `DailyRecord` $r$:

- `cleanerAmount` and `profit` are stored directly as entered (there is no automatic deduction formula between them).
- `account` (`Cleaner Acc`, `Company Acc`, or `Cash`) identifies the channel/account where the job payment was recorded; it does **not** alter profit calculations except for grouping inside **Account Breakdown**.
- Effective transaction date used by queries, sorting, and period filters:

$$\text{effectiveDate}_{\text{daily}}(r) = \begin{cases} \text{entryDate}(r) & \text{if } \text{entryDate}(r) \text{ converts to a valid Date} \\ \text{createdAt}(r) & \text{otherwise} \end{cases}$$

### 12.3 Account Recovery Status Normalization & Profit Calculation

For each record $r$, missing or legacy values are strictly treated as `Pending`:

$$\text{status}(r) = \begin{cases} \text{Completed} & \text{if } r.\text{accountRecoveryStatus} = \text{"Completed"} \\ \text{Pending} & \text{otherwise} \end{cases}$$

Given the set of daily records $D_P$ whose `effectiveDate` falls in the selected period $[s, e)$, let $C_P = \{ r \in D_P \mid \text{status}(r) = \text{Completed} \}$:

$$\text{totalProfit}(P) = \text{round}_2\!\left(\sum_{r \in C_P} r.\text{profit}\right)$$

$$\text{totalCleanerAmount}(P) = \text{round}_2\!\left(\sum_{r \in C_P} r.\text{cleanerAmount}\right)$$

$$\text{completedRecords}(P) = |C_P|, \qquad \text{pendingRecords}(P) = |D_P| - |C_P|$$

Where $\text{round}_2(x) = \text{Math.round}(x \times 100) / 100$ prevents IEEE-754 floating-point drift (such as `12.300000000000001`).

**Account Breakdown** groups only $C_P$ by `account`:

$$\text{profit}(a) = \sum_{\substack{r \in C_P \\ r.\text{account} = a}} r.\text{profit}, \qquad \text{count}(a) = \left|\{ r \in C_P \mid r.\text{account} = a \}\right|$$

### 12.4 Worked Example (Toggling Status)

Suppose today (`2026-12-29`) has three daily records and one expense:

| Record | Account | Status | Cleaner Amount | Profit | Included in Profit Totals? |
| --- | --- | --- | --- | --- | --- |
| Job A | Company Acc | `Pending` | `$100` | `$200` | No (`Excluded`) |
| Job B | Cash | `Completed` | `$80` | `$150` | Yes |
| Job C (legacy, no status field) | Cleaner Acc | `Pending` (default) | `$60` | `$999` | No (`Excluded`) |
| Expense 1 (`expenseDate`: `2026-12-29`) | — | — | — | `$30` (expense) | Separate Expense Overview only |

- **Initial Daily totals (`2026-12-29`):** `totalProfit = $150`, `totalCleanerAmount = $80`, `completedRecords = 1`, `pendingRecords = 2`, `totalExpenses = $30`.
- **After switching Job A to `Completed`:** `totalProfit = $350`, `totalCleanerAmount = $180`, `completedRecords = 2`, `pendingRecords = 1` (`totalExpenses` remains `$30`).
- **After switching Job A back to `Pending`:** `totalProfit = $150`, `totalCleanerAmount = $80`, `completedRecords = 1`, `pendingRecords = 2`.

### 12.5 Expense Calculations

For each `Expense` $x$:

$$\text{effectiveDate}_{\text{expense}}(x) = \begin{cases} \text{expenseDate}(x) & \text{if } \text{expenseDate}(x) \text{ converts to a valid Date} \\ \text{createdAt}(x) & \text{otherwise} \end{cases}$$

Given expenses $E_P$ inside $[s, e)$:

$$\text{totalExpenses}(P) = \text{round}_2\!\left(\sum_{x \in E_P} x.\text{amount}\right), \qquad \text{expenseCount}(P) = |E_P|$$

$$\text{averageExpense}(P) = \begin{cases} \text{round}_2\!\left(\dfrac{\text{totalExpenses}(P)}{|E_P|}\right) & \text{if } |E_P| > 0 \\ 0 & \text{if } |E_P| = 0 \end{cases}, \qquad \text{highestExpense}(P) = \begin{cases} \max_{x \in E_P} x.\text{amount} & \text{if } |E_P| > 0 \\ 0 & \text{if } |E_P| = 0 \end{cases}$$

### 12.6 Date-Based Period Boundaries (`server/src/utils/dateUtils.js`)

Given reference calendar date $(Y, M, D)$ (from `?date=YYYY-MM-DD`, which the client supplies using the browser's local date):

| Period | Start (Inclusive, UTC `00:00:00`) | End (Exclusive, UTC `00:00:00`) | Chart Grouping Format | Bucket Count |
| --- | --- | --- | --- | --- |
| **`daily`** | `(Y, M, D)` | `(Y, M, D + 1)` | `%Y-%m-%d` | `1` (e.g. `29 Dec`) |
| **`weekly`** | Sunday of week: `(Y, M, D - dayOfWeek)` | `start + 7 days` | `%Y-%m-%d` | `7` (`Sun 27` … `Sat 2`) |
| **`monthly`** | `(Y, M, 1)` | `(Y, M + 1, 1)` | `%Y-%m-%d` | `28–31` (`1` … `31`) |
| **`yearly`** | `(Y, 0, 1)` | `(Y + 1, 0, 1)` | `%Y-%m` | `12` (`Jan` … `Dec`) |

Using `Date.UTC` addition handles leap years (`2024-02` = 29 days, `2026-02` = 28 days) and year rollovers (week of `2026-12-29` spans `2026-12-27` through `2027-01-02`, displaying `27 Dec 2026 – 2 Jan 2027`).

---

## 13. Dashboard and Data Visualization

All dashboard components are driven by a single `GET /api/dashboard?period=<period>&date=<YYYY-MM-DD>` request.

### Profit Overview Section

| Component | Visualization / UI | Data Field (`profitOverview.*`) | Purpose |
| --- | --- | --- | --- |
| **Completed Profit Hero** | Forest-green hero banner | `totalProfit`, `completedRecords`, `pendingRecords` | Headline recovered profit for the active period. |
| **Completed Profit Card** | Currency KPI tile | `totalProfit` | Confirms total recovered profit from Completed records. |
| **Cleaner Payments Card** | Currency KPI tile | `totalCleanerAmount` | Total cleaner payouts tied to Completed records. |
| **Completed Records Card** | Sage count KPI tile | `completedRecords` | Number of jobs included in profit calculations. |
| **Pending Records Card** | Amber count KPI tile | `pendingRecords` | Number of jobs currently excluded from profit totals. |
| **Profit Activity Chart** | Recharts `BarChart` (`daily`) / `AreaChart` (`weekly`/`monthly`/`yearly`) | `chart[]` (`{ label, fullLabel, profit, count }`) | Zero-filled completed profit trend over the active period. Uses a bar chart on `daily` because a single data point is visually clearer as a bar than an area dot. |
| **Account Breakdown** | List card | `accountBreakdown[]` (`{ account, profit, count }`) | Completed profit and record count grouped by `Cleaner Acc`, `Company Acc`, and `Cash`. |
| **Recent Daily Records** | Table (desktop) / Cards (mobile) | `recentRecords[]` (up to 5) | Latest entries in the period with inline `RecoveryStatusSelect`, `Excluded` markers for pending rows, and a period **Export Excel** button. |

### Expense Overview Section

| Component | Visualization / UI | Data Field (`expenseOverview.*`) | Purpose |
| --- | --- | --- | --- |
| **Total Expenses Hero** | Warm-umber hero banner | `totalExpenses`, `expenseCount` | Headline independent spending total for the active period. |
| **Expense Entries Card** | Count KPI tile | `expenseCount` | Number of expenses occurring inside the period. |
| **Average Expense Card** | Currency KPI tile | `averageExpense` | Mean expense value per recorded entry. |
| **Highest Expense Card** | Warm-tinted currency KPI tile | `highestExpense` | Largest single outlay in the period. |
| **Expense Activity Chart** | Recharts `BarChart` (`#9A5B37` bars) | `chart[]` (`{ label, fullLabel, amount, count }`) | Zero-filled spending distribution by `expenseDate`. |
| **Recent Expenses** | Table (desktop) / Cards (mobile) | `recentExpenses[]` (up to 5) | Latest expenses in the period (with `Recorded date` hint when `expenseDate` is missing) and a period **Export Excel** button. |

---

## 14. Excel Export Functionality

Exports are generated server-side with **`exceljs` (`^4.4.0`)** in `server/src/utils/excelExport.js` and downloaded as binary blobs via `downloadExcelFile()` in `client/src/utils/formatters.js`.

### Workbook Specifications

| Workbook | Endpoint | Worksheet Name | Header Colours | Columns | Totals Row Formula |
| --- | --- | --- | --- | --- | --- |
| **Daily Records** | `GET /api/daily/export` | `Daily Records` | `#172820` bg / `#F8F7F0` text (bold) | `Date`, `Suburb`, `Cleaner`, `Cleaner Amount`, `Account`, `Account Recovery Status`, `Profit` | `SUMIF(F2:F{n},"Completed",D2:D{n})` (Cleaner Amount) & `SUMIF(F2:F{n},"Completed",G2:G{n})` (Profit) |
| **Expenses** | `GET /api/expenses/export` | `Expenses` | `#2D2621` bg / `#F6F2EC` text (bold) | `Expense Date`, `Description`, `Amount` | `SUM(C2:C{n})` (Total Expenses) |

### Formatting & Data Typing

- **Dates:** Normalized to UTC midnight `Date` instances with Excel format `'dd mmm yyyy'`, ensuring accurate calendar dates in both Microsoft Excel and Google Sheets.
- **Numbers:** Coerced via `Number()` (with `Number.isFinite` fallback to `0`) and formatted as `'$#,##0.00'`. Stored as true numeric cells rather than strings so formulas and pivots work immediately.
- **Status cells (Daily Records):** Green fill (`#E5EDCF`) / `#29462B` bold text for `Completed`; amber fill (`#FEF3D6`) / `#8A5A10` bold text for `Pending`.
- **Usability:** Frozen header row (`ySplit: 1`), auto-filter enabled across headers and data rows, alternating zebra row shading (`#F8F8F3`), wrapped expense descriptions, and tailored column widths (`15`–`40`).

### Filename Convention

Generated by `buildExportFilename(suffix)` in both frontend and backend utilities using local `YYYY-MM-DD_HH-mm-ss` timestamps (hyphens instead of colons for cross-OS compatibility):

- Daily Records page: `2026-12-29_20-02-16_Shine_Daily_Ledger.xlsx`
- Expenses page: `2026-12-29_20-02-16_Shine_Expense_Log.xlsx`
- Dashboard period exports: `2026-12-29_20-02-16_Shine_Daily_Ledger_Monthly.xlsx` / `2026-12-29_20-02-16_Shine_Expense_Log_Weekly.xlsx` (suffix reflects active `Daily`, `Weekly`, `Monthly`, or `Yearly` filter)

### Empty & Error Handling

- On the UI, clicking **Export Excel** with `0` matching rows shows an informative error toast without downloading an empty sheet.
- On the backend API directly, `0` matching records returns a valid header-only `.xlsx` workbook with auto-filter on row 1 (no totals row appended).
- Network/API errors returned as JSON blobs are parsed by `downloadExcelFile()` and surfaced through `Toast`.

---

## 15. Installation and Local Development Setup

### Prerequisites

- **Node.js** `18+` and **npm**
- **MongoDB** (local MongoDB server or a MongoDB Atlas cluster connection string)
- **Git**

### Step-by-Step Setup

1. **Clone the repository**

```bash
git clone git@github.com:ShivanshS635/Cleaning-Projecct.git
cd Cleaning-Project
```

2. **Install all dependencies**

```bash
npm install
npm run install:all
```

*(Runs `npm install --prefix server && npm install --prefix client`.)*

3. **Configure backend environment (`server/.env`)**

Copy `server/.env.example` to `server/.env` and replace placeholder values:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/cleanledger_business
PORT=5000
CLIENT_URL=http://localhost:5173
```

For MongoDB Atlas, set `MONGODB_URI` to your cluster's connection string (never commit real credentials).

4. **Configure frontend environment (`client/.env`, optional for local dev)**

Copy `client/.env.example` to `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

5. **Run both servers in development**

```bash
npm run dev
```

- Frontend (Vite): `http://localhost:5173`
- Backend (Express): `http://localhost:5000`
- Health check: `http://localhost:5000/api/health`

### Available npm Scripts

| Location | Script | Command | Purpose |
| --- | --- | --- | --- |
| Root | `npm run install:all` | `npm install --prefix server && npm install --prefix client` | Install server and client dependencies |
| Root | `npm run dev` | `concurrently "npm run dev --prefix server" "npm run dev --prefix client"` | Start backend and frontend concurrently |
| Root | `npm run build` | `npm run build --prefix client` | Build frontend production bundle into `client/dist/` |
| Root | `npm start` | `npm start --prefix server` | Run backend server in production mode |
| `client/` | `npm run dev` | `vite` | Start Vite dev server |
| `client/` | `npm run build` | `vite build` | Build production assets |
| `client/` | `npm run preview` | `vite preview` | Preview built `dist/` bundle locally |
| `server/` | `npm run dev` | `nodemon src/server.js` | Run backend with file-watch restart |
| `server/` | `npm start` | `node src/server.js` | Run backend directly with Node |

---

## 16. Environment Variables

| Variable | Layer | Required | Default | Example Placeholder | Purpose |
| --- | --- | --- | --- | --- | --- |
| `MONGODB_URI` | Backend (`server/.env`) | **Yes** | None (throws at startup) | `mongodb://127.0.0.1:27017/cleanledger_business` | MongoDB connection URI passed to `mongoose.connect()`. |
| `PORT` | Backend (`server/.env`) | No | `5000` | `5000` | Port on which Express listens. |
| `CLIENT_URL` | Backend (`server/.env`) | No | `http://localhost:5173` | `https://your-app.vercel.app` | Allowed CORS origin (trailing slashes stripped automatically). |
| `VITE_API_URL` | Frontend (`client/.env`) | No | `http://localhost:5000/api` | `https://your-api.example.com/api` | Base URL baked into the Vite bundle for Axios requests. |

---

## 17. Error Handling and Validation

| Layer / Scenario | How It Is Handled |
| --- | --- |
| **Frontend form validation** | HTML5 `required`, `min="0"`, `step="0.01"`, plus JS guards in `saveRecord` / `saveExpense` showing error toasts before calling the API. |
| **Backend date validation** | `parseDateOnly()` verifies both regex format (`YYYY-MM-DD`) and real calendar dates (rejecting `2026-02-31` or non-leap `2026-02-29`). Invalid dates return HTTP `400`. |
| **Backend enum & field allowlisting** | Controllers explicitly pick allowed fields from `req.body` and reject invalid `accountRecoveryStatus` or `period` values with HTTP `400`. |
| **Mongoose schema validation** | `runValidators: true` on `findByIdAndUpdate`; `errorHandler` formats `ValidationError` messages as HTTP `400`. |
| **Invalid MongoDB ObjectId** | `CastError` is caught by `errorHandler` and returns `400 { "message": "Invalid record ID" }`. |
| **Missing record** | `PUT` and `DELETE` return `404 { "message": "Record not found" }` when no document matches `:id`. |
| **Database connection failure** | `server.js` logs `Unable to start server: <error>` and exits with code `1` before opening the HTTP port. |
| **Network / API failures (UI)** | `Dashboard` renders `.inline-alert` (ignoring cancelled `AbortController` requests); `DailyData` and `Expenses` display error `Toast` notifications. |
| **Empty datasets** | UI shows clear contextual empty states with navigation links; dashboard charts show empty-period copy instead of blank axes; Excel export API returns a valid header-only `.xlsx`. |
| **Corrupted / missing legacy dates** | Aggregations wrap `$entryDate` / `$expenseDate` in `$convert` (`onError: null, onNull: null`) with `$ifNull` fallback to `$createdAt`. Frontend `parseValidDate()` returns `null` (displayed as `—`) for unparseable dates. |
| **Regex injection in search** | `escapeRegex()` escapes regex metacharacters before constructing `new RegExp(...)`. |

---

## 18. Security Considerations

### Implemented Measures

- **Secret & artifact hygiene:** `.gitignore` excludes `.env`, `node_modules/`, `dist/`, `*.log`, and `.DS_Store`. Environment templates (`.env.example`) contain only placeholders.
- **Origin-restricted CORS:** `cors({ origin: clientOrigin })` restricts browser requests to the configured `CLIENT_URL`.
- **Field allowlisting:** Create and update controllers pick only expected fields from `req.body` rather than passing raw request bodies into Mongoose models (mitigating mass-assignment).
- **Regex escaping:** Search strings are escaped before passing to `RegExp`.
- **Strict validation:** Invalid enum values, negative cleaner/expense amounts, invalid dates, and malformed IDs are rejected with `400`.

### Not Implemented (Recommended Improvements for Production Exposure)

- **No authentication or authorization:** All API routes and UI pages are currently open without login, JWT/session management, or role-based access control.
- **No rate limiting or security headers:** Neither `express-rate-limit` nor `helmet` is configured.
- **No server-side request size limit customization or schema sanitization middleware** beyond `express.json()` and Mongoose casting.
- **Dependency audit:** Installing `exceljs` surfaced npm audit advisories in transitive dependencies (primarily older `uuid` / `glob` / `fstream` packages inside `exceljs`). Monitor upstream updates or evaluate patches carefully before exposing Excel parsing/generation to untrusted inputs.

---

## 19. Deployment Architecture

Verified deployment configuration found in the repository:

- **Frontend (`client/vercel.json`):** Configured for **Vercel** static SPA hosting with a catch-all rewrite so direct visits or refreshes on `/daily` and `/expenses` serve `/index.html`:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

  - Build command: `npm run build` (inside `client/`: `vite build`).
  - Output directory: `dist`.
  - Required env variable: `VITE_API_URL` pointing to the deployed backend API base URL (including `/api`).

- **Backend (`server/`):** No platform-specific manifest (`render.yaml`, `Dockerfile`, `Procfile`, etc.) is committed in the repository. It runs as a standard Node.js process (`npm start` → `node src/server.js`) and requires:
  - `MONGODB_URI` (MongoDB Atlas or self-hosted MongoDB)
  - `PORT` (typically injected by the host)
  - `CLIENT_URL` set to the exact deployed frontend origin (for CORS)

---

## 20. Testing and Quality Assurance

### Automated Test Status

There is **no automated test framework or `test` script** configured in root, `client/package.json`, or `server/package.json`.

### Recommended Test Matrix

| Category | Test Case | Expected Result |
| --- | --- | --- |
| **Expense Date** | Create an expense with a past `expenseDate` (e.g. last month) | Saved as UTC midnight; displays that exact date; counted in that month, not current month. |
| **Expense Date (Legacy)** | Read and edit an expense document with no `expenseDate` | Renders `createdAt` with `Recorded date` hint; editing saves the selected `expenseDate`. |
| **Invalid Dates** | `POST /api/expenses` with `expenseDate: "2026-02-31"` | Returns HTTP `400 { "message": "Invalid expense date." }`. |
| **Recovery Status Default** | Legacy `DailyRecord` without `accountRecoveryStatus` | Treated as `Pending` in UI, `GET /api/daily?status=Pending`, and excluded from profit totals. |
| **Profit Gating Toggle** | Create `Pending` record ($200 profit) → switch inline to `Completed` → switch back to `Pending` | Profit excludes $200, then increases by $200, then decreases by $200 across Dashboard totals, charts, account breakdown, and Daily Records tiles. |
| **Separation** | Check `GET /api/dashboard` response | Contains `profitOverview` and `expenseOverview`; contains no `netProfit` or combined figure. |
| **Time Filters & Boundaries** | Query `daily`, `weekly`, `monthly`, `yearly` around `2026-12-29` | `weekly` includes `2026-12-27`–`2027-01-02`; `monthly` excludes `2027-01-01`; `yearly` excludes `2027`. |
| **Excel Export** | Export filtered Daily Records and Expenses; open in Excel & Google Sheets | Genuine `.xlsx` opens cleanly with bold headers, `dd mmm yyyy` dates, `$#,##0.00` numeric cells, working `SUMIF`/`SUM` formulas, and `YYYY-MM-DD_HH-mm-ss_*.xlsx` filename. |
| **Mobile Layout** | Inspect at `360px`, `390px`, `430px`, and `760px` | Cards replace tables, bottom nav stays fixed with clear spacing, inputs do not trigger iOS zoom, modals open as bottom sheets. |

### Manual Build Verification Command

```bash
npm run build
```

---

## 21. Known Limitations

Confirmed from inspecting the current codebase:

1. **No authentication or authorization:** Anyone with network access to the frontend or backend can view, modify, export, or delete all records.
2. **No automated test suite:** No unit, integration, or end-to-end test runner is configured.
3. **No pagination:** `GET /api/daily` and `GET /api/expenses` return all matching documents in one response and filter client-side; large multi-year datasets may degrade load time.
4. **No explicit MongoDB indexes:** Only default `_id` indexes exist; adding indexes on `entryDate`, `expenseDate`, `account`, and `accountRecoveryStatus` would improve query performance at scale.
5. **No Entry Date picker in Daily Records modal:** Although the backend model and API accept/store `entryDate`, `DailyData.jsx` does not currently render a date input field for creating or editing a daily record's transaction date.
6. **Single-origin CORS config:** `CLIENT_URL` accepts a single URL string rather than an allowlist of multiple origins (e.g., preview deployments + production).
7. **Hardcoded currency, accounts, and week start:** Figures are formatted in USD (`$`), account options are hardcoded to `['Cleaner Acc', 'Company Acc', 'Cash']`, and weeks always start on Sunday (`getUTCDay()`).
8. **Duplicate packages in root `package.json`:** `lucide-react`, `react-router-dom`, and `recharts` appear in root `package.json` with different major versions than `client/package.json` (which Vite actually uses).
9. **Large single frontend JS chunk:** Production build outputs one ~790 kB minified (~231 kB gzipped) JS bundle because Recharts and routes are not code-split (triggers Vite's 500 kB chunk warning).
10. **Export timestamp timezone difference:** UI downloads generate `DATE_TIME` filenames in the browser's local timezone; direct API hits generate them in the server's local timezone.

---

## 22. Future Enhancements and Roadmap

Proposed improvements (not currently implemented):

- **Authentication & RBAC:** Add user authentication (JWT/session) with admin vs. staff permissions.
- **Entry Date Picker on Daily Records:** Expose `entryDate` inside the `DailyData.jsx` modal to match the Expense form.
- **Server-Side Pagination & MongoDB Indexes:** Paginate `/api/daily` and `/api/expenses` and add compound indexes on date and status fields.
- **Automated Testing:** Add Vitest/Jest unit tests for `dateUtils.js` and `formatters.js`, Supertest + `mongodb-memory-server` API tests, and Playwright E2E flows.
- **Code Splitting:** Lazy-load routes and Recharts chunks to reduce initial JS payload.
- **Configurable Settings:** Support customizable currency symbol, locale, week start day (Sunday vs. Monday), and dynamic account list.
- **Multi-Origin CORS Allowlist:** Support comma-separated origins in `CLIENT_URL` for Vercel preview deployments.
- **Bulk Actions:** Allow marking multiple pending records as `Completed` in one batch action.
- **Root `package.json` Cleanup:** Remove unused frontend packages from root `package.json` so only `concurrently` remains at the root.

---

## 23. Contributing Guidelines

1. Fork the repository and clone your fork locally.
2. Create a descriptive feature branch from `main` (e.g., `git checkout -b feat/daily-entry-date-picker`).
3. Keep changes focused and follow existing conventions (ESM modules, explicit allowlisted controller updates, shared CSS design tokens in `client/src/index.css`, UTC date helpers in `dateUtils.js`).
4. Verify your changes:
   - Run `npm run build` to ensure the Vite production bundle compiles cleanly.
   - Manually verify affected CRUD operations, `Pending`/`Completed` profit gating, date filters, mobile layouts, and `.xlsx` exports.
5. Never commit `.env` files, secrets, or database credentials.
6. Commit with clear messages and open a pull request summarizing the change, testing performed, and any schema or API updates.

---

## 24. Screenshots

No application screenshots are currently stored in the repository (only brand logo assets exist in `client/public/shine-group-emblem.png` and `client/public/shine-group-logo.jpeg`).

To add screenshots later, save PNG/WebP captures under `docs/screenshots/` and replace the placeholders below with relative links:

- **Desktop — Overview (Profit & Expense Overviews + Time Filters):** `[Add screenshot: docs/screenshots/dashboard-desktop.png]`
- **Desktop — Daily Records (Inline Recovery Status + Filters):** `[Add screenshot: docs/screenshots/daily-records-desktop.png]`
- **Desktop — Expenses (Expense Date Picker + Summary):** `[Add screenshot: docs/screenshots/expenses-desktop.png]`
- **Mobile — Card List, Bottom Nav & Bottom-Sheet Modal:** `[Add screenshot: docs/screenshots/mobile-view.png]`
- **Generated Excel (`.xlsx`) Report in Excel / Google Sheets:** `[Add screenshot: docs/screenshots/excel-export-sample.png]`

---

## 25. License

This repository **does not currently include a `LICENSE` file**, so no open-source license is declared. All rights remain reserved by the repository owner unless a license is added.

---

## 26. Final Project Summary

**Shine Group** is a purpose-built MERN financial operations ledger engineered around two strict accounting invariants: **profit and expenses are completely independent metrics**, and **daily job profit is recognized only when its Account Recovery Status is `Completed`**. Powered by React 19, Vite 6, Express 5, Mongoose 8, MongoDB `$facet` aggregations, Recharts 2, and ExcelJS 4, the platform combines UTC-accurate period reporting (`Daily`, `Weekly`, `Monthly`, `Yearly`), inline status reconciliation, legacy-safe date handling, genuine formula-backed `.xlsx` exports with `DATE_TIME` filenames, and a polished mobile-first interface with card lists, bottom-sheet modals, and sticky bottom navigation.
