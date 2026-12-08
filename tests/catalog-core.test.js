"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const CatalogCore = require("../catalog-core.js");

const {
  DEFAULT_CONFIG,
  DEFAULT_BOXES,
  FALLBACK_IMAGE,
  MAX_IMAGE_BYTES,
  ALLOWED_IMAGE_TYPES,
  isSupabaseConfigured,
  escapeHtml,
  sanitizeImageUrl,
  mapRowToBox,
  mapBoxToRow,
  validateConfigInput,
  validateBoxInput,
  validateImageFile,
  buildStoragePath
} = CatalogCore;

test("constants and default catalog data match specification", () => {
  assert.deepEqual(DEFAULT_CONFIG, {
    zaloPhone: "0909000111",
    hotlineDisplay: "0909 000 111"
  });
  assert.equal(FALLBACK_IMAGE, "./assets/box-staff.webp");
  assert.equal(MAX_IMAGE_BYTES, 5 * 1024 * 1024);
  assert.deepEqual(ALLOWED_IMAGE_TYPES, ["image/jpeg", "image/png", "image/webp"]);

  assert.equal(Array.isArray(DEFAULT_BOXES), true);
  assert.equal(DEFAULT_BOXES.length, 6);
  assert.deepEqual(
    DEFAULT_BOXES.map((b) => b.id),
    ["AT-01", "AT-02", "AT-03", "AT-04", "AT-05", "AT-06"]
  );
  assert.deepEqual(
    DEFAULT_BOXES.map((b) => b.sortOrder),
    [10, 20, 30, 40, 50, 60]
  );
  for (const box of DEFAULT_BOXES) {
    assert.equal(box.isActive, true);
    assert.equal(box.items.length, 4);
    assert.equal(box.tiers.length, 3);
  }
  assert.equal(DEFAULT_BOXES[0].name, "Hộp Sum Vầy 01");
  assert.equal(DEFAULT_BOXES[5].name, "Hộp Gia Bảo Thượng Hạng");
  assert.equal(DEFAULT_BOXES[5].price, "2.650.000đ");
});

test("UMD bundle attaches window.CatalogCore in browser context", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "catalog-core.js"), "utf8");
  const sandbox = { window: {} };
  sandbox.globalThis = sandbox.window;
  vm.runInNewContext(source, sandbox);

  assert.equal(typeof sandbox.window.CatalogCore, "object");
  assert.equal(typeof sandbox.window.CatalogCore.escapeHtml, "function");
  assert.equal(sandbox.window.CatalogCore.FALLBACK_IMAGE, "./assets/box-staff.webp");
  assert.equal(sandbox.window.CatalogCore.DEFAULT_BOXES.length, 6);
});

test("isSupabaseConfigured rejects missing, invalid, and placeholder configs", () => {
  assert.equal(isSupabaseConfigured(null), false);
  assert.equal(isSupabaseConfigured(undefined), false);
  assert.equal(isSupabaseConfigured({}), false);
  assert.equal(isSupabaseConfigured({ url: "", anonKey: "" }), false);
  assert.equal(
    isSupabaseConfigured({
      url: "https://YOUR_PROJECT.supabase.co",
      anonKey: "real-anon-key-123"
    }),
    false
  );
  assert.equal(
    isSupabaseConfigured({
      url: "https://abc.supabase.co",
      anonKey: "YOUR_ANON_KEY"
    }),
    false
  );
  assert.equal(
    isSupabaseConfigured({
      url: "ftp://abc.supabase.co",
      anonKey: "real-anon-key-123"
    }),
    false
  );
  assert.equal(
    isSupabaseConfigured({
      url: "not-a-url",
      anonKey: "real-anon-key-123"
    }),
    false
  );
  assert.equal(
    isSupabaseConfigured({
      url: "https://abc.supabase.co",
      anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.valid"
    }),
    true
  );
  assert.equal(
    isSupabaseConfigured({
      url: "http://127.0.0.1:54321",
      anonKey: "local-dev-anon-key"
    }),
    true
  );
});

test("escapeHtml escapes XSS payloads and handles null/undefined", () => {
  assert.equal(
    escapeHtml(`<img src=x onerror="alert('1')">&`),
    "&lt;img src=x onerror=&quot;alert(&#39;1&#39;)&quot;&gt;&amp;"
  );
  assert.equal(escapeHtml(null), "");
  assert.equal(escapeHtml(undefined), "");
  assert.equal(escapeHtml(12345), "12345");
  assert.equal(escapeHtml("Hộp Tết An Thịnh"), "Hộp Tết An Thịnh");
});

test("sanitizeImageUrl allows safe URLs and rejects unsafe schemes", () => {
  assert.equal(sanitizeImageUrl("https://cdn.example.com/box.webp"), "https://cdn.example.com/box.webp");
  assert.equal(sanitizeImageUrl("  http://localhost:8080/a.png  "), "http://localhost:8080/a.png");
  assert.equal(sanitizeImageUrl("./assets/box-vip.webp"), "./assets/box-vip.webp");
  assert.equal(sanitizeImageUrl("/assets/a.png"), "/assets/a.png");

  assert.equal(sanitizeImageUrl("javascript:alert(1)"), FALLBACK_IMAGE);
  assert.equal(sanitizeImageUrl("JAVASCRIPT:alert(1)"), FALLBACK_IMAGE);
  assert.equal(sanitizeImageUrl("data:text/html,<script>alert(1)</script>"), FALLBACK_IMAGE);
  assert.equal(sanitizeImageUrl("data:image/svg+xml,<svg onload=alert(1)>"), FALLBACK_IMAGE);
  assert.equal(sanitizeImageUrl("//evil.example.com/x.png"), FALLBACK_IMAGE);
  assert.equal(sanitizeImageUrl("/\\evil.example.com/x.png"), FALLBACK_IMAGE);
  assert.equal(sanitizeImageUrl('https://cdn.example.com/a.webp" onerror="alert(1)'), FALLBACK_IMAGE);
  assert.equal(sanitizeImageUrl('./assets/a.webp" onerror="alert(1)'), FALLBACK_IMAGE);
  assert.equal(sanitizeImageUrl(""), FALLBACK_IMAGE);
  assert.equal(sanitizeImageUrl("   "), FALLBACK_IMAGE);
  assert.equal(sanitizeImageUrl(null), FALLBACK_IMAGE);
  assert.equal(sanitizeImageUrl(42), FALLBACK_IMAGE);
});

test("mapRowToBox and mapBoxToRow round-trip and normalize malformed items/tiers", () => {
  const dbRow = {
    id: "AT-09",
    name: "Hộp Phú Quý",
    tier: "vip",
    tier_label: "VIP · Đặc biệt",
    price: "2.100.000đ",
    vat: "VAT 10%",
    discount: "Giảm đến 20%",
    dim: "40 × 38 × 11 cm",
    img: "https://abc.supabase.co/storage/v1/object/public/box-images/AT-09.webp",
    summary: "Tóm tắt",
    story: "Câu chuyện",
    items: [
      ["  Trà Ô Long  ", " 100g "],
      ["   ", ""],
      null,
      ["Hạt điều", ""]
    ],
    tiers: [
      [" 10 – 29 hộp ", " -10% "],
      ["", "   "]
    ],
    is_active: false,
    sort_order: "70"
  };

  const box = mapRowToBox(dbRow);
  assert.deepEqual(box, {
    id: "AT-09",
    name: "Hộp Phú Quý",
    tier: "vip",
    tierLabel: "VIP · Đặc biệt",
    price: "2.100.000đ",
    vat: "VAT 10%",
    discount: "Giảm đến 20%",
    dim: "40 × 38 × 11 cm",
    img: "https://abc.supabase.co/storage/v1/object/public/box-images/AT-09.webp",
    summary: "Tóm tắt",
    story: "Câu chuyện",
    items: [["Trà Ô Long", "100g"], ["Hạt điều", ""]],
    tiers: [["10 – 29 hộp", "-10%"]],
    isActive: false,
    sortOrder: 70
  });

  const backToRow = mapBoxToRow({
    ...box,
    items: [...box.items, ["  ", "  "]],
    tiers: [...box.tiers, ["", ""]]
  });
  assert.deepEqual(backToRow, {
    id: "AT-09",
    name: "Hộp Phú Quý",
    tier: "vip",
    tier_label: "VIP · Đặc biệt",
    price: "2.100.000đ",
    vat: "VAT 10%",
    discount: "Giảm đến 20%",
    dim: "40 × 38 × 11 cm",
    img: "https://abc.supabase.co/storage/v1/object/public/box-images/AT-09.webp",
    summary: "Tóm tắt",
    story: "Câu chuyện",
    items: [["Trà Ô Long", "100g"], ["Hạt điều", ""]],
    tiers: [["10 – 29 hộp", "-10%"]],
    is_active: false,
    sort_order: 70
  });
});

test("mapRowToBox defaults unsafe img, non-array items/tiers, isActive, and sortOrder", () => {
  const box = mapRowToBox({
    id: "AT-10",
    name: "Hộp Test",
    tier: "staff",
    img: "javascript:alert(1)",
    items: null,
    tiers: "not-an-array",
    sort_order: "not-a-number"
  });

  assert.equal(box.img, FALLBACK_IMAGE);
  assert.deepEqual(box.items, []);
  assert.deepEqual(box.tiers, []);
  assert.equal(box.isActive, true);
  assert.equal(box.sortOrder, 0);
});

test("validateConfigInput normalizes phone and rejects invalid inputs with Vietnamese errors", () => {
  const valid = validateConfigInput({
    zaloPhone: "0909 000-111.2",
    hotlineDisplay: "  0909 000 111  "
  });
  assert.equal(valid.ok, true);
  assert.deepEqual(valid.errors, []);
  assert.deepEqual(valid.value, {
    zaloPhone: "09090001112",
    hotlineDisplay: "0909 000 111"
  });

  const invalid = validateConfigInput({
    zaloPhone: "12345",
    hotlineDisplay: "   "
  });
  assert.equal(invalid.ok, false);
  assert.equal(invalid.errors.length, 2);

  const nonDigit = validateConfigInput({
    zaloPhone: "0909abc111",
    hotlineDisplay: "0909 000 111"
  });
  assert.equal(nonDigit.ok, false);
  assert.equal(nonDigit.errors.length, 1);
});

test("validateBoxInput accepts valid box and rejects invalid fields", () => {
  const ok = validateBoxInput({
    id: "AT-01",
    name: "Hộp Sum Vầy 01",
    tier: "staff",
    price: "490.000đ"
  });
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.errors, []);

  const badAll = validateBoxInput({
    id: "Hộp 01!",
    name: "  ",
    tier: "enterprise",
    price: ""
  });
  assert.equal(badAll.ok, false);
  assert.equal(badAll.errors.length, 4);

  const shortId = validateBoxInput({
    id: "A",
    name: "Hộp A",
    tier: "vip",
    price: "1.000.000đ"
  });
  assert.equal(shortId.ok, false);
  assert.equal(shortId.errors.length, 1);

  const missingId = validateBoxInput({
    name: "Hộp A",
    tier: "partner",
    price: "1.000.000đ"
  });
  assert.equal(missingId.ok, false);
  assert.equal(missingId.errors.length, 1);
});

test("validateImageFile validates MIME type and max file size", () => {
  assert.deepEqual(validateImageFile({ type: "image/webp", size: 1024 }), {
    ok: true,
    error: null
  });
  assert.deepEqual(validateImageFile({ type: "image/jpeg", size: MAX_IMAGE_BYTES }), {
    ok: true,
    error: null
  });
  assert.deepEqual(validateImageFile({ type: "image/png", size: 1 }), {
    ok: true,
    error: null
  });

  const gif = validateImageFile({ type: "image/gif", size: 1024 });
  assert.equal(gif.ok, false);
  assert.equal(typeof gif.error, "string");
  assert.ok(gif.error.length > 0);

  const pdf = validateImageFile({ type: "application/pdf", size: 1024 });
  assert.equal(pdf.ok, false);

  const tooBig = validateImageFile({ type: "image/webp", size: MAX_IMAGE_BYTES + 1 });
  assert.equal(tooBig.ok, false);

  const empty = validateImageFile({ type: "image/webp", size: 0 });
  assert.equal(empty.ok, false);

  const missing = validateImageFile(null);
  assert.equal(missing.ok, false);
});

test("buildStoragePath produces ASCII-safe storage keys and strips traversal", () => {
  assert.equal(
    buildStoragePath("AT-01", "Hộp Tết (mới).JPG", 1700000000000),
    "AT-01-1700000000000.jpg"
  );
  assert.equal(
    buildStoragePath("AT-01", "../evil.PNG", 1700000000000),
    "AT-01-1700000000000.png"
  );
  assert.equal(
    buildStoragePath("../Hộp Tết 01!", "anh..dep.JPEG", 1700000000000),
    "Hop-Tet-01-1700000000000.jpeg"
  );
  assert.equal(
    buildStoragePath("AT-02", "malware.svg", 1700000000000),
    "AT-02-1700000000000.webp"
  );
  assert.equal(
    buildStoragePath("../../../", "no-extension", 1700000000000),
    "box-1700000000000.webp"
  );

  const withDefaultNow = buildStoragePath("AT-03", "cover.webp");
  assert.match(withDefaultNow, /^AT-03-\d+\.webp$/);
});
