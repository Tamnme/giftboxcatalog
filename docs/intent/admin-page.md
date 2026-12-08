# Statement of Intent — Catalog Admin Page

- **Outcome:** A simple `/admin.html` page that lets non-technical staff add, edit, hide (sold-out), or delete gift boxes, upload box photos, and update the Zalo/hotline contact info — publishing live to `index.html` immediately on Save.
- **User:** Non-technical shop owner or sales staff (primarily on laptop, usable on mobile) updating the catalog during peak Tet season.
- **Why now:** Editing hardcoded `BOXES` and `CONFIG` inside `index.html` is too technical and slow for frequent seasonal price, stock, and photo updates.
- **Success:** Staff can log in with a single admin account, upload a photo and edit a box or hotline number, hit Save, and immediately see the updated catalog on the live Cloudflare Pages link.
- **Constraint:** Simplest possible, $0-maintenance stack — plain HTML/CSS/JS (no build step or heavy framework) hosted on **Cloudflare Pages**, backed by **Supabase** (free tier for Postgres data, single-admin auth, and image uploads).
- **Out of scope:** Multi-user roles/permissions, editing hero copy/page layout/price-tier tabs, order or click analytics, e-commerce cart/checkout, and self-hosted backend servers.
