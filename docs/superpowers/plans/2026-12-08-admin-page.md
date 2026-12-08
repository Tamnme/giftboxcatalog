# Tet Gift Catalog Admin Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a zero-build-step `/admin.html` console and live Supabase data integration for `index.html` so non-technical staff can manage Tet gift boxes, photos, sold-out visibility, and Zalo/hotline settings on Cloudflare Pages.

**Architecture:** Plain HTML/CSS/JS served directly from Cloudflare Pages, backed by Supabase free tier (Postgres for `site_config` and `boxes`, Email/Password Auth for a single admin account, and a public `box-images` Storage bucket for photo uploads). Pure mapping, validation, escaping, and storage-path logic lives in a shared UMD module (`catalog-core.js`) tested via `node --test` and reused by both `index.html` and `admin.html`.

**Tech Stack:** Plain HTML5/CSS3/Vanilla JS (UMD), `@supabase/supabase-js@2` (jsDelivr CDN), Supabase (Postgres + Auth + Storage), Cloudflare Pages, Node.js built-in test runner (`node --test`).

**Spec:** `docs/superpowers/specs/2026-12-08-admin-page-design.md`

## Global Constraints

- Zero build step and zero frontend framework; all runtime assets must load directly from static files on Cloudflare Pages.
- Load Supabase JS v2 via UMD `<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>` for compatibility with Zalo's in-app browser.
- UI language is Vietnamese for both `index.html` and `admin.html`.
- All dynamic text rendered via `innerHTML` must pass through `CatalogCore.escapeHtml()`, and all image URLs must pass through `CatalogCore.sanitizeImageUrl()`.
- Public visitors (`anon`) may only `SELECT` `site_config` and `boxes` where `is_active = true`; all writes and storage uploads require `authenticated` role.
- Out of scope: multi-user roles, hero/layout/tab editing, analytics, cart/checkout, self-hosted backend.

## Review Focus

1. **XSS in admin-entered text:** Admin inputs containing `<`, `>`, `"`, `'`, `&` (e.g. `<img src=x onerror=alert(1)>`) must render as escaped literal text in both `index.html` and `admin.html` — pinned in Task 1 (`escapeHtml` tests).
2. **Unsafe image URLs:** Values like `javascript:alert(1)` or `data:text/html,...` stored in `img` must be rejected and replaced with `./assets/box-staff.webp` — pinned in Task 1 (`sanitizeImageUrl` tests).
3. **Malformed `items` / `tiers` arrays:** Blank rows from the admin editor or `null`/non-array JSONB from Postgres must be stripped/normalized cleanly without crashing rendering — pinned in Task 1 (`mapRowToBox` & `mapBoxToRow` tests).
4. **Vietnamese/special characters in uploaded filenames & box IDs:** Filenames like `Hộp Tết 2027 (mới).JPG` or `../evil.png` must produce safe ASCII storage keys in `box-images`, and invalid file types or >5 MB files must be rejected before upload — pinned in Task 1 (`buildStoragePath` & `validateImageFile` tests).
5. **Unconfigured or unreachable Supabase:** Placeholder `SUPABASE_CONFIG` values or network failures must fall back cleanly to `DEFAULT_CONFIG` + `DEFAULT_BOXES` on `index.html` and show a clear setup notice on `admin.html` — pinned in Task 1 (`isSupabaseConfigured` tests) and verified in Tasks 3–4.

---

### Task 1: Shared Core Module & Unit Tests (`catalog-core.js`)

**Files:**
- Create: `catalog-core.js`
- Test: `tests/catalog-core.test.js`

**Interfaces:**
- Consumes: none (pure JS, zero DOM or network dependencies).
- Produces (exported via `module.exports` in Node and `window.CatalogCore` in browser):
  - `DEFAULT_CONFIG: { zaloPhone: string, hotlineDisplay: string }`
  - `DEFAULT_BOXES: Array<Box>` (the 6 current boxes `AT-01`..`AT-06` with `isActive: true`, `sortOrder: 10..60`)
  - `FALLBACK_IMAGE: "./assets/box-staff.webp"`
  - `MAX_IMAGE_BYTES: 5 * 1024 * 1024`
  - `ALLOWED_IMAGE_TYPES: ["image/jpeg", "image/png", "image/webp"]`
  - `isSupabaseConfigured(cfg: { url?: string, anonKey?: string } | null | undefined): boolean`
  - `escapeHtml(value: unknown): string`
  - `sanitizeImageUrl(url: unknown): string`
  - `mapRowToBox(row: Record<string, unknown>): Box`
  - `mapBoxToRow(box: Box): Record<string, unknown>`
  - `validateConfigInput(input: { zaloPhone?: string, hotlineDisplay?: string }): { ok: boolean, errors: string[], value: { zaloPhone: string, hotlineDisplay: string } }`
  - `validateBoxInput(input: Partial<Box>): { ok: boolean, errors: string[] }`
  - `validateImageFile(file: { type?: string, size?: number } | null | undefined): { ok: boolean, error: string | null }`
  - `buildStoragePath(boxId: string, filename: string, nowMs?: number): string`

- [ ] **Step 1: Write failing unit tests in `tests/catalog-core.test.js`**

Write tests using `node:test` and `node:assert/strict` covering:
- `isSupabaseConfigured`: returns `false` for `null`, empty strings, or placeholder values containing `YOUR_PROJECT` / `YOUR_ANON_KEY`; returns `true` for a valid `https://abc.supabase.co` + non-placeholder key.
- `escapeHtml`: escapes `<img src=x onerror="alert('1')">&` to `&lt;img src=x onerror=&quot;alert(&#39;1&#39;)&quot;&gt;&amp;`; handles `null`/`undefined` as `""`.
- `sanitizeImageUrl`: allows `https://...`, `http://...`, `./assets/box-vip.webp`, `/assets/a.png`; rejects `javascript:alert(1)`, `data:text/html,hi`, and empty string by returning `FALLBACK_IMAGE`.
- `mapRowToBox` & `mapBoxToRow`: round-trips snake_case DB columns (`tier_label`, `is_active`, `sort_order`) ↔ camelCase UI fields (`tierLabel`, `isActive`, `sortOrder`); normalizes `null`/non-array `items`/`tiers` to `[]` and filters out blank pairs like `["  ", ""]`.
- `validateConfigInput`: accepts `{ zaloPhone: "0909000111", hotlineDisplay: "0909 000 111" }`; strips spaces/dashes in `zaloPhone` or rejects non-digit/short (<8 digits) numbers and empty `hotlineDisplay`.
- `validateBoxInput`: accepts a valid box; rejects missing `id`, invalid `id` characters (anything outside `[A-Za-z0-9_-]`), missing `name`, invalid `tier` (not in `staff|partner|vip`), missing `price`.
- `validateImageFile`: accepts `{ type: "image/webp", size: 1024 }`; rejects `image/gif`, `application/pdf`, and files `> 5 * 1024 * 1024` bytes with Vietnamese error messages.
- `buildStoragePath`: converts `("AT-01", "Hộp Tết (mới).JPG", 1700000000000)` to `"AT-01-1700000000000.jpg"` and strips path traversal (`"../evil.PNG"` → `"AT-01-1700000000000.png"`).

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test tests/catalog-core.test.js`
Expected: FAIL with `Cannot find module '../catalog-core.js'`.

- [ ] **Step 3: Implement `catalog-core.js`**

Implement UMD wrapper (`(function (root, factory) { ... })(typeof self !== 'undefined' ? self : this, function () { ... })`) exporting all functions and constants listed in **Interfaces**, copying the exact 6 existing boxes (`AT-01`..`AT-06`) and `DEFAULT_CONFIG` from `index.html`.

- [ ] **Step 4: Run tests to verify all pass**

Run: `node --test tests/catalog-core.test.js`
Expected: All tests PASS with exit code 0.

---

### Task 2: Supabase Schema, Seed Data, and Client Config

**Files:**
- Create: `supabase/schema.sql`
- Create: `supabase/seed.sql`
- Create: `supabase-config.js`

**Interfaces:**
- Consumes: `DEFAULT_CONFIG` and `DEFAULT_BOXES` data structure from Task 1.
- Produces:
  - Postgres tables `public.site_config` and `public.boxes` with RLS enabled and policies matching Spec Section 5.
  - Supabase Storage bucket `box-images` (`public = true`) and `storage.objects` RLS policies.
  - `window.SUPABASE_CONFIG = { url: "https://YOUR_PROJECT.supabase.co", anonKey: "YOUR_ANON_KEY" }` in `supabase-config.js`.

- [ ] **Step 1: Create `supabase/schema.sql`**

Include:
1. `create table if not exists public.site_config` (`id integer primary key default 1 check (id = 1)`, `zalo_phone text not null`, `hotline_display text not null`, `updated_at timestamptz not null default now()`).
2. `create table if not exists public.boxes` with all columns from Spec Section 5 (`id`, `name`, `tier`, `tier_label`, `price`, `vat`, `discount`, `dim`, `img`, `summary`, `story`, `items`, `tiers`, `is_active`, `sort_order`, `updated_at`).
3. `updated_at` trigger function `public.set_updated_at()` attached to both tables on `before update`.
4. `alter table ... enable row level security` and idempotent `drop policy if exists` + `create policy` statements:
   - `site_config`: `SELECT` for `anon, authenticated`; `INSERT`, `UPDATE` for `authenticated`.
   - `boxes`: `SELECT` for `anon` (`is_active = true`), `SELECT` for `authenticated` (`true`), `INSERT/UPDATE/DELETE` for `authenticated`.
5. `insert into storage.buckets (id, name, public) values ('box-images', 'box-images', true) on conflict (id) do nothing;` plus `storage.objects` policies for `box-images` (`SELECT` public, `INSERT/UPDATE/DELETE` `authenticated`).

- [ ] **Step 2: Create `supabase/seed.sql`**

Insert `site_config` (`id = 1`, `0909000111`, `0909 000 111`) and the 6 boxes (`AT-01`..`AT-06`, `sort_order` 10..60, `is_active = true`) with `on conflict (id) do nothing` so the script is safe to re-run.

- [ ] **Step 3: Create `supabase-config.js`**

Define `window.SUPABASE_CONFIG` with placeholder `url` and `anonKey` and a short Vietnamese/English comment pointing to `docs/SETUP.md`.

- [ ] **Step 4: Verify SQL syntax and config file load**

Run: `node -e "global.window={}; require('./supabase-config.js'); const core=require('./catalog-core.js'); console.log('configured:', core.isSupabaseConfigured(window.SUPABASE_CONFIG));"`
Expected: prints `configured: false` with exit code 0. Verify `supabase/schema.sql` and `supabase/seed.sql` contain all required policies and all 6 box IDs (`AT-01`..`AT-06`).

---

### Task 3: Public Catalog Live Data Loading (`index.html`)

**Files:**
- Modify: `index.html:590-854`

**Interfaces:**
- Consumes: `window.supabase.createClient`, `window.SUPABASE_CONFIG`, `window.CatalogCore` (`DEFAULT_CONFIG`, `DEFAULT_BOXES`, `isSupabaseConfigured`, `mapRowToBox`, `escapeHtml`, `sanitizeImageUrl`).
- Produces: Live-loaded public catalog at `index.html` with automatic fallback to `DEFAULT_CONFIG` / `DEFAULT_BOXES`.

- [ ] **Step 1: Add CDN and local script tags to `index.html`**

Before the inline `<script>` in `index.html`, add:
```html
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="./supabase-config.js"></script>
<script src="./catalog-core.js"></script>
```

- [ ] **Step 2: Refactor `index.html` inline script to load live data with safe rendering**

Update the inline `<script>`:
- Replace hardcoded `CONFIG` and `BOXES` literals with mutable `let CONFIG = { ...CatalogCore.DEFAULT_CONFIG };` and `let BOXES = CatalogCore.DEFAULT_BOXES.slice();`.
- Extract `applyConfig()` to update `#topZalo` and `#footerZalo` (`href` and `textContent`).
- Make `getTabs()` compute `TABS` dynamically from current `BOXES.length` so `Tất cả (N)` reflects live data.
- Wrap all dynamic text fields in `renderCatalog()`, `openSheet()`, and `updateShortlistBar()` with `CatalogCore.escapeHtml()`, and wrap `box.img` with `CatalogCore.sanitizeImageUrl()`.
- Add `async function loadLiveCatalog()`:
  - If `!CatalogCore.isSupabaseConfigured(window.SUPABASE_CONFIG)` or `!window.supabase`, call `applyConfig()`, `renderFilters()`, `renderCatalog()` immediately using defaults.
  - Otherwise, render a subtle loading message (`Đang tải danh mục hộp quà...`) in `#catalog`, fetch `site_config` (`.eq("id", 1).maybeSingle()`) and `boxes` (`.eq("is_active", true).order("sort_order", { ascending: true }).order("id", { ascending: true })`) via `Promise.all`.
  - On success, update `CONFIG` (if row exists) and `BOXES` (mapped via `CatalogCore.mapRowToBox`, even if empty array → show friendly empty message `Hiện chưa có mẫu hộp nào đang mở bán.`).
  - On error, `console.warn` and fall back cleanly to `DEFAULT_CONFIG` + `DEFAULT_BOXES`.
  - Finally call `applyConfig()`, `renderFilters()`, `renderCatalog()`.

- [ ] **Step 3: Verify `index.html` renders cleanly without errors**

Start a local static server (e.g., `npx --yes serve -l 4173 .` or `python3 -m http.server 4173`) and verify:
- Opening `http://localhost:4173/index.html` renders all 6 fallback boxes with zero console errors when `supabase-config.js` has placeholder values.
- Filter chips (`Tất cả (6)`, `Nhân viên`, `Đối tác`, `VIP`), bottom sheet modal, and shortlist bar all continue working.

---

### Task 4: Admin Console (`admin.html`)

**Files:**
- Create: `admin.html`

**Interfaces:**
- Consumes: `window.supabase.createClient`, `window.SUPABASE_CONFIG`, `window.CatalogCore` (`isSupabaseConfigured`, `escapeHtml`, `sanitizeImageUrl`, `mapRowToBox`, `mapBoxToRow`, `validateConfigInput`, `validateBoxInput`, `validateImageFile`, `buildStoragePath`, `DEFAULT_CONFIG`).
- Produces: Complete single-file Vietnamese admin console at `/admin.html`.

- [ ] **Step 1: Build `admin.html` layout & CSS reusing the catalog palette**

Reuse the existing CSS variables (`--paper`, `--paper-light`, `--paper-warm`, `--wood-dark`, `--wood`, `--wood-soft`, `--persimmon`, `--persimmon-deep`, `--marigold`, `--border`) and `Be Vietnam Pro` font. Include responsive styles for:
- Setup warning banner (shown when `!CatalogCore.isSupabaseConfigured(window.SUPABASE_CONFIG)`).
- Centered Login Card (`Đăng nhập quản trị`: Email, Mật khẩu, submit button, inline error box).
- Sticky Admin Topbar (`Quản trị Catalog Ấm Xuân`, `Xem catalog ↗` link to `./index.html`, `Đăng xuất` button).
- Contact Settings Card (`Thông tin liên hệ`: `zaloPhone`, `hotlineDisplay`, `Lưu thông tin` button).
- Gift Box List Card (`Danh sách hộp quà`, count badge, `+ Thêm hộp mới` button, responsive box rows with thumbnail, ID, name, tier, price, `sort_order`, `Đang bán / Tạm ẩn` toggle switch, `Sửa` and `Xóa` buttons).
- Box Editor Modal (`Thêm hộp mới` / `Chỉnh sửa hộp`): form fields for all box properties, image file picker with instant preview, dynamic repeatable row editors for `Thành phần bên trong hộp` (`items`) and `Bảng chiết khấu` (`tiers`), inline validation error summary, `Hủy` and `Lưu hộp quà` buttons.
- Toast notification (`#toast`) for save/delete/error feedback.

- [ ] **Step 2: Wire Supabase Auth gate and session listener**

- If `!CatalogCore.isSupabaseConfigured(window.SUPABASE_CONFIG)`, show setup banner and hide login/workspace.
- Otherwise initialize `const sb = window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey)`.
- Check `sb.auth.getSession()` on load and subscribe to `sb.auth.onAuthStateChange(...)`.
- Handle login form submit via `sb.auth.signInWithPassword({ email, password })` with loading state and Vietnamese error message (`Sai email hoặc mật khẩu, vui lòng kiểm tra lại.`).
- Handle logout via `sb.auth.signOut()`.

- [ ] **Step 3: Wire Contact Settings CRUD and Box List + Quick Toggle + Delete**

- `loadAdminData()`: fetches `site_config` (`id = 1`) and all `boxes` (ordered by `sort_order asc, id asc`), renders contact inputs and box list with `CatalogCore.escapeHtml()` and `CatalogCore.sanitizeImageUrl()`.
- Contact Save: validates with `CatalogCore.validateConfigInput()`, calls `sb.from("site_config").upsert({ id: 1, zalo_phone, hotline_display })`, shows toast.
- Quick Active Toggle: updates `sb.from("boxes").update({ is_active }).eq("id", box.id)`; disables toggle while in-flight and reverts checkbox + shows error toast if update fails.
- Delete Box: `window.confirm(\`Xóa vĩnh viễn hộp ${box.id} — ${box.name}?\`)`, calls `sb.from("boxes").delete().eq("id", box.id)`, refreshes list, shows toast.

- [ ] **Step 4: Wire Box Editor Modal (Create/Edit + Photo Upload + Dynamic Rows)**

- Opening modal for **Create**: clears form, enables `id` input, sets default `tier = "staff"`, `isActive = true`, `sortOrder = (maxSortOrder + 10)`, and seeds 1 empty item row + 1 empty discount tier row.
- Opening modal for **Edit**: populates all fields from selected box, sets `id` input `readOnly = true`, shows existing image preview, renders existing `items` and `tiers` rows.
- File picker `change` event: validates with `CatalogCore.validateImageFile(file)`; if invalid, clears input and displays error; if valid, shows local preview via `URL.createObjectURL(file)` (revoking previous object URL).
- Form submit:
  1. Collect form values + dynamic `items`/`tiers` pairs, validate with `CatalogCore.validateBoxInput()`.
  2. Disable submit button (`Đang lưu...`).
  3. If a new image file was selected: compute `path = CatalogCore.buildStoragePath(box.id, file.name)`, upload via `sb.storage.from("box-images").upload(path, file, { contentType: file.type, upsert: false })`, then get public URL via `sb.storage.from("box-images").getPublicUrl(path)`.
  4. Map via `CatalogCore.mapBoxToRow(box)` and call `insert` (create) or `update().eq("id", box.id)` (edit). Handle duplicate-ID Postgres error `23505` with a clear Vietnamese message (`Mã hộp này đã tồn tại, vui lòng chọn mã khác.`).
  5. Close modal, reload list, show success toast.

- [ ] **Step 5: Verify `admin.html` locally**

Open `http://localhost:4173/admin.html` in a browser (with placeholder `supabase-config.js`) and verify:
- Zero console errors.
- Setup banner renders clearly explaining next steps in `docs/SETUP.md`.
- Responsive layout works on both desktop and mobile viewport widths.

---

### Task 5: Setup & Cloudflare Pages Deployment Guide (`docs/SETUP.md`)

**Files:**
- Create: `docs/SETUP.md`

**Interfaces:**
- Consumes: `supabase/schema.sql`, `supabase/seed.sql`, `supabase-config.js`.
- Produces: Step-by-step operator guide in Vietnamese/English.

- [ ] **Step 1: Write `docs/SETUP.md`**

Cover 6 concise, numbered steps:
1. Create a free Supabase project (choose Singapore `ap-southeast-1` region for lowest latency in Vietnam).
2. Run `supabase/schema.sql` then `supabase/seed.sql` in Supabase SQL Editor.
3. Create 1 admin user in **Authentication → Users → Add user** (email + password, check "Auto Confirm User"), and disable **Authentication → Providers → Email → Allow new users to sign up**.
4. Copy **Project URL** and **anon public key** from **Project Settings → API** into `supabase-config.js`.
5. Deploy to **Cloudflare Pages** (connect Git repo or drag-and-drop folder; Framework preset: `None`, Build command: empty, Output directory: `/`).
6. Smoke-test checklist: open `/admin.html`, log in, edit a box price + upload a photo + toggle sold-out, refresh `/index.html` to confirm live updates.

- [ ] **Step 2: Run final verification**

Run: `node --test tests/catalog-core.test.js`
Expected: All unit tests pass. Confirm all referenced files exist in the workspace.
