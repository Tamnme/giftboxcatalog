# Design Spec — Tet Gift Catalog Admin Page

**Date:** 2026-12-08  
**Intent:** `docs/intent/admin-page.md`

---

## 1. Intent & Why

The B2B Tet gift catalog (`index.html`) is currently a single static HTML file with `CONFIG` and `BOXES` hardcoded in JavaScript. During peak Tet season, non-technical shop owners and sales staff need to update prices, discounts, box contents, photos, sold-out status, and the Zalo/hotline number frequently without editing HTML or asking a developer.

## 2. Goals, Non-Goals, and Constraints

### Goals
- Provide `/admin.html` for non-technical staff to log in and manage:
  - Gift boxes: create, edit, hide/show (sold-out toggle), reorder (`sort_order`), and delete.
  - Box photos: upload images directly from laptop or phone.
  - Contact settings: Zalo phone number and display hotline.
- Publish saved changes live to `index.html` immediately.
- Keep `index.html` fast and reliable in Zalo's in-app mobile browser, with graceful fallback if Supabase is unconfigured or temporarily unreachable.

### Non-Goals (Out of Scope)
- Multi-user roles, permissions, or approval workflows.
- Editing hero copy, B2B value strip, page layout, or price-tier tab definitions.
- Order tracking, click analytics, e-commerce cart, or online checkout.
- Self-hosted backend servers or paid hosting infrastructure.

### Constraints
- **Zero build step / zero frontend framework:** Plain HTML, CSS, and vanilla JS.
- **Hosting:** Cloudflare Pages (static files served directly from repo root).
- **Backend:** Supabase free tier (Postgres + Auth + Storage).
- **UI language:** Vietnamese for both public catalog and admin console.
- **Security:** Public visitors can only read active boxes and contact config; only an authenticated admin account can write data or upload/delete images. All dynamic text rendered into HTML must be escaped against XSS.

---

## 3. Approaches Considered

| Approach | Summary | Trade-offs |
|---|---|---|
| **A. Plain HTML/JS + Supabase on Cloudflare Pages (Picked)** | Keep static `index.html`, add `admin.html` + shared `catalog-core.js` + `supabase-config.js`, backed by Supabase Postgres, Auth, and Storage. | Zero build step, $0 free tier, instant live updates, built-in photo storage and login. Requires one-time Supabase project setup. |
| **B. Full-stack framework (Next.js/Astro) + Cloudflare D1/R2** | Build custom API routes, auth sessions, and image uploads on Cloudflare Workers/D1/R2. | Introduces build tooling, backend maintenance, and custom auth code — over-engineered for 6–12 gift boxes. |
| **C. Static JSON + GitHub API / Decap CMS** | Admin commits JSON/images to Git; Cloudflare Pages rebuilds on push. | 1–2 minute publish delay per edit, awkward mobile photo upload UX, Git-centric mental model for non-technical staff. |

**Decision:** Approach A — simplest $0-maintenance stack that supports instant live publishing, single-admin login, and direct photo uploads on Cloudflare Pages.

---

## 4. Architecture & File Layout

```
tet-gift-catalog/
├── index.html                   # Public catalog (fetches live data from Supabase, falls back to defaults)
├── admin.html                   # Admin login + contact editor + box manager + photo upload
├── supabase-config.js           # Single place for SUPABASE_URL and SUPABASE_ANON_KEY
├── catalog-core.js              # Pure shared helpers (defaults, mapping, validation, escaping, storage path)
├── assets/                      # Existing static fallback images
├── supabase/
│   ├── schema.sql               # Tables, RLS policies, storage bucket & storage policies
│   └── seed.sql                 # Idempotent seed of current CONFIG + 6 BOXES (AT-01..AT-06)
├── tests/
│   └── catalog-core.test.js     # Node built-in tests (`node --test`) for catalog-core.js
└── docs/
    ├── SETUP.md                 # Step-by-step Supabase + Cloudflare Pages deployment guide
    └── intent/admin-page.md     # Confirmed Statement of Intent
```

Both `index.html` and `admin.html` load `@supabase/supabase-js@2` via jsDelivr UMD CDN (`https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2`), `supabase-config.js`, and `catalog-core.js`. UMD `<script>` tags ensure maximum compatibility with older Zalo in-app WebViews and require no bundler.

---

## 5. Database & Storage Design (`supabase/schema.sql`)

### Table: `public.site_config`
Singleton table (`id = 1`) holding contact info:
- `id integer primary key default 1 check (id = 1)`
- `zalo_phone text not null` (digits only, e.g. `0909000111`)
- `hotline_display text not null` (formatted display, e.g. `0909 000 111`)
- `updated_at timestamptz not null default now()`

### Table: `public.boxes`
- `id text primary key` (short SKU code, e.g. `AT-01`)
- `name text not null`
- `tier text not null check (tier in ('staff', 'partner', 'vip'))`
- `tier_label text not null`
- `price text not null`
- `vat text not null`
- `discount text not null`
- `dim text not null`
- `img text not null`
- `summary text not null`
- `story text not null`
- `items jsonb not null default '[]'::jsonb` — array of `[name, qty]` string pairs
- `tiers jsonb not null default '[]'::jsonb` — array of `[qtyRange, discountPct]` string pairs
- `is_active boolean not null default true`
- `sort_order integer not null default 0`
- `updated_at timestamptz not null default now()`

### Storage Bucket: `box-images`
- Public bucket (`public = true`) for serving uploaded box images directly via public URL.
- Allowed file types (validated client-side): `image/jpeg`, `image/png`, `image/webp`.
- Max file size (validated client-side): 5 MB.
- Object key format: `<sanitized-box-id>-<timestamp>.<ext>` (e.g., `AT-01-1733660000000.webp`).

### Row Level Security (RLS) & Auth
- **Auth setup:** Public signups disabled in Supabase Dashboard → Authentication → Providers → Email. Admin user(s) created manually in Supabase Dashboard.
- **`site_config` policies:**
  - `SELECT`: `anon`, `authenticated`
  - `INSERT`, `UPDATE`: `authenticated` only
- **`boxes` policies:**
  - `SELECT` for `anon`: `is_active = true`
  - `SELECT` for `authenticated`: all rows (`true`)
  - `INSERT`, `UPDATE`, `DELETE`: `authenticated` only
- **`storage.objects` policies (bucket `box-images`):**
  - `SELECT`: `public` (`bucket_id = 'box-images'`)
  - `INSERT`, `UPDATE`, `DELETE`: `authenticated` only (`bucket_id = 'box-images'`)

---

## 6. Public Catalog (`index.html`) Behavior

1. On page load, initialize from `CatalogCore.DEFAULT_CONFIG` and `CatalogCore.DEFAULT_BOXES` only if Supabase is unconfigured or fetch fails.
2. When `SUPABASE_CONFIG` has valid credentials, fetch `site_config` (row `id = 1`) and `boxes` (`is_active = true`, ordered by `sort_order asc, id asc`) in parallel using `Promise.all`.
3. Show a subtle loading state in `#catalog` while fetching; once resolved, update `CONFIG` and `BOXES`, re-render filter chips (updating `Tất cả (N)`), re-render catalog cards, and update `#topZalo` and `#footerZalo` links.
4. If the Supabase fetch fails or times out, log a warning to console and silently render `DEFAULT_CONFIG` + `DEFAULT_BOXES` so buyers never see a broken page.
5. Escape every dynamic text field via `CatalogCore.escapeHtml()` and validate every image URL via `CatalogCore.sanitizeImageUrl()` before injecting into `innerHTML`.

---

## 7. Admin Console (`admin.html`) Behavior

1. **Auth Gate:**
   - On load, check `supabase.auth.getSession()`.
   - If unauthenticated, display a centered login form (Email + Password, Vietnamese labels, inline error display).
   - If `SUPABASE_CONFIG` still has placeholder values, show a clear setup banner pointing to `docs/SETUP.md`.
   - When authenticated, display the admin header (`Quản trị Catalog Ấm Xuân`, link to `./index.html`, `Đăng xuất` button) and main workspace.
2. **Contact Settings Card (`Thông tin liên hệ`):**
   - Inputs: `Số Zalo (chỉ gồm số)` and `Hotline hiển thị`.
   - Validates via `CatalogCore.validateConfigInput()`; saves via `upsert({ id: 1, ... })` with loading state and status toast.
3. **Gift Box List (`Danh sách hộp quà`):**
   - Header with box count and `+ Thêm hộp mới` button.
   - Responsive card/table list showing thumbnail, ID, name, tier badge, price, sort order, **Active/Hidden toggle** (`Đang bán` / `Tạm ẩn`), Edit button, and Delete button.
   - Toggling `Đang bán / Tạm ẩn` updates `is_active` immediately in Supabase and reverts UI state on error.
   - Deleting prompts `confirm("Xóa vĩnh viễn hộp <ID> — <Name>?")` before deleting from `boxes`.
4. **Box Editor Modal (`Thêm hộp mới` / `Chỉnh sửa hộp`):**
   - Fields for all `boxes` columns: `id` (disabled when editing existing box), `name`, `tier` (select: `staff`, `partner`, `vip`), `tierLabel`, `price`, `vat`, `discount`, `dim`, `sortOrder`, `isActive`, `summary`, `story`.
   - **Photo upload:** Shows current photo preview + file picker (`image/jpeg, image/png, image/webp`, max 5 MB). Picking a file previews it locally; hitting Save uploads to `box-images` bucket first, retrieves `getPublicUrl()`, and saves the URL to `boxes.img`. Editing without choosing a new file preserves the existing `img`.
   - **Dynamic row editors:**
     - `Thành phần bên trong hộp` (`items`): add/remove `[Tên món, Định lượng]` rows.
     - `Bảng chiết khấu` (`tiers`): add/remove `[Mốc số lượng, Mức giảm]` rows.
   - Validates via `CatalogCore.validateBoxInput()` before uploading or saving; disables Save button while submitting to prevent duplicate writes.

---

## 8. What's Left to the Builder

- Exact CSS spacing, responsive breakpoints, and toast animation styling in `admin.html` (reusing the existing warm palette tokens from `index.html`).
- Exact Vietnamese microcopy for loading states and validation messages, provided they remain clear and non-technical.
