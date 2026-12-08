(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.CatalogCore = factory();
  }
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this), function () {
  "use strict";

  const FALLBACK_IMAGE = "./assets/box-staff.webp";
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
  const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
  const ALLOWED_TIERS = ["staff", "partner", "vip"];
  const ALLOWED_IMAGE_EXTS = ["jpg", "jpeg", "png", "webp"];

  const DEFAULT_CONFIG = {
    zaloPhone: "0909000111",
    hotlineDisplay: "0909 000 111"
  };

  const DEFAULT_BOXES = [
    {
      id: "AT-01",
      name: "Hộp Sum Vầy 01",
      tier: "staff",
      tierLabel: "Nhân viên · Không rượu",
      price: "490.000đ",
      vat: "VAT 8%",
      discount: "Giảm đến 15%",
      dim: "30 × 24 × 9 cm",
      img: "./assets/box-staff.webp",
      summary: "Trà Ô Long Cầu Đất, Hạt điều rang củi, Mứt gừng mật ong, Bánh quy bơ Pháp.",
      story: "Gọn gàng, ấm áp sắc đỏ hồng và hương trà mứt truyền thống — tối ưu ngân sách tặng toàn thể nhân viên.",
      items: [["Trà Ô Long Cầu Đất", "100g"], ["Hạt điều rang củi", "150g"], ["Mứt gừng mật ong", "150g"], ["Bánh quy bơ Pháp", "120g"]],
      tiers: [["20 – 49 hộp", "-8%"], ["50 – 99 hộp", "-12%"], ["100+ hộp", "-15%"]],
      isActive: true,
      sortOrder: 10
    },
    {
      id: "AT-02",
      name: "Hộp Cúc Vàng 02",
      tier: "staff",
      tierLabel: "Nhân viên · Không rượu",
      price: "650.000đ",
      vat: "VAT 8%",
      discount: "Giảm đến 18%",
      dim: "34 × 26 × 9.5 cm",
      img: "./assets/box-staff.webp",
      summary: "Trà Shan Tuyết cổ thụ, Hạnh nhân rang bơ, Macca Đắk Lắk, Nho khô nguyên cành.",
      story: "Cảm hứng hoa cúc vàng và nông sản tuyển chọn, hộp cứng ép kim kèm túi giấy đồng bộ.",
      items: [["Trà Shan Tuyết cổ thụ", "100g"], ["Hạnh nhân rang bơ", "180g"], ["Hạt macca Đắk Lắk", "180g"], ["Nho khô nguyên cành", "150g"]],
      tiers: [["20 – 49 hộp", "-10%"], ["50 – 99 hộp", "-14%"], ["100+ hộp", "-18%"]],
      isActive: true,
      sortOrder: 20
    },
    {
      id: "AT-03",
      name: "Hộp An Nhiên 03",
      tier: "partner",
      tierLabel: "Đối tác · Bán chạy",
      price: "950.000đ",
      vat: "VAT 10%",
      discount: "Giảm đến 20%",
      dim: "36 × 36 × 10 cm",
      img: "./assets/box-partner.webp",
      summary: "Vang đỏ Chile Reserva, Hạt macca nứt vỏ, Hạt dẻ cười Mỹ, Sô-cô-la đen thủ công.",
      story: "Cân bằng giữa vang đỏ nhập khẩu và đặc sản Việt — mẫu được phòng mua hàng chọn nhiều nhất.",
      items: [["Vang đỏ Chile Reserva", "750ml"], ["Hạt macca nứt vỏ", "200g"], ["Hạt dẻ cười Mỹ", "180g"], ["Sô-cô-la đen thủ công", "100g"]],
      tiers: [["20 – 49 hộp", "-10%"], ["50 – 99 hộp", "-15%"], ["100+ hộp", "-20%"]],
      isActive: true,
      sortOrder: 30
    },
    {
      id: "AT-04",
      name: "Hộp Đoàn Viên 04",
      tier: "partner",
      tierLabel: "Đối tác · 2 Tầng",
      price: "1.280.000đ",
      vat: "VAT 10%",
      discount: "Giảm đến 22%",
      dim: "38 × 36 × 10.5 cm",
      img: "./assets/box-partner.webp",
      summary: "Vang đỏ Ý Primitivo, Trà Sen Tây Hồ, Hạt điều vỏ lụa loại 1, Mật ong hoa rừng.",
      story: "Hộp cứng 2 tầng tông đỏ hồng và chỉ vàng kim, miễn phí ép kim logo doanh nghiệp & thiệp chúc Tết.",
      items: [["Vang đỏ Ý Primitivo", "750ml"], ["Trà Sen Tây Hồ", "100g"], ["Hạt điều vỏ lụa loại 1", "200g"], ["Mật ong hoa rừng", "250ml"]],
      tiers: [["20 – 49 hộp", "-12%"], ["50 – 99 hộp", "-18%"], ["100+ hộp", "-22%"]],
      isActive: true,
      sortOrder: 40
    },
    {
      id: "AT-05",
      name: "Hộp Phú Quý VIP 05",
      tier: "vip",
      tierLabel: "VIP · Sức khỏe",
      price: "1.890.000đ",
      vat: "VAT 10%",
      discount: "Giảm đến 22%",
      dim: "40 × 38 × 11 cm",
      img: "./assets/box-vip.webp",
      summary: "Vang Pháp Grand Cru, Đông trùng hạ thảo, Hạt macca & óc chó, Trà Phổ Nhĩ bánh.",
      story: "Quà biếu sức khỏe sang trọng cho khách hàng trọng điểm và đối tác lâu năm.",
      items: [["Vang Pháp Grand Cru", "750ml"], ["Đông trùng hạ thảo", "15g"], ["Hạt macca & óc chó", "400g"], ["Trà Phổ Nhĩ bánh", "150g"]],
      tiers: [["10 – 29 hộp", "-10%"], ["30 – 59 hộp", "-16%"], ["60+ hộp", "-22%"]],
      isActive: true,
      sortOrder: 50
    },
    {
      id: "AT-06",
      name: "Hộp Gia Bảo Thượng Hạng",
      tier: "vip",
      tierLabel: "Executive · Hộp Gỗ",
      price: "2.650.000đ",
      vat: "VAT 10%",
      discount: "Giảm đến 25%",
      dim: "42 × 40 × 12 cm",
      img: "./assets/box-vip.webp",
      summary: "Single Malt Whisky 12YO, Yến sào chưng đường phèn (6 hũ), Trà Ô Long, Hộp gỗ óc chó.",
      story: "Hộp gỗ óc chó khắc logo đồng, kèm tách trà gốm lam Bát Tràng dành riêng cho Ban Lãnh Đạo.",
      items: [["Single Malt Whisky 12YO", "700ml"], ["Yến sào chưng đường phèn", "6 hũ"], ["Trà Ô Long thượng hạng", "150g"], ["Hộp gỗ óc chó & gốm lam", "1 bộ"]],
      tiers: [["10 – 29 hộp", "-12%"], ["30 – 59 hộp", "-18%"], ["60+ hộp", "-25%"]],
      isActive: true,
      sortOrder: 60
    }
  ];

  function toStringSafe(value) {
    return value === null || value === undefined ? "" : String(value);
  }

  function normalizePairs(value) {
    if (!Array.isArray(value)) {
      return [];
    }
    const result = [];
    for (let i = 0; i < value.length; i += 1) {
      const pair = value[i];
      if (!Array.isArray(pair)) {
        continue;
      }
      const first = toStringSafe(pair[0]).trim();
      const second = toStringSafe(pair[1]).trim();
      if (!first && !second) {
        continue;
      }
      result.push([first, second]);
    }
    return result;
  }

  function parseSortOrder(value) {
    if (value === null || value === undefined || value === "") {
      return 0;
    }
    const num = Number(value);
    return Number.isFinite(num) ? num : 0;
  }

  function isSupabaseConfigured(cfg) {
    if (!cfg || typeof cfg !== "object") {
      return false;
    }
    const url = typeof cfg.url === "string" ? cfg.url.trim() : "";
    const anonKey = typeof cfg.anonKey === "string" ? cfg.anonKey.trim() : "";
    if (!url || !anonKey) {
      return false;
    }
    if (
      url.indexOf("YOUR_PROJECT") !== -1 ||
      url.indexOf("YOUR_ANON_KEY") !== -1 ||
      anonKey.indexOf("YOUR_PROJECT") !== -1 ||
      anonKey.indexOf("YOUR_ANON_KEY") !== -1
    ) {
      return false;
    }
    if (!/^https?:\/\//i.test(url)) {
      return false;
    }
    try {
      const parsed = new URL(url);
      return (parsed.protocol === "https:" || parsed.protocol === "http:") && Boolean(parsed.hostname);
    } catch (_err) {
      return false;
    }
  }

  function escapeHtml(value) {
    if (value === null || value === undefined) {
      return "";
    }
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizeImageUrl(url) {
    if (typeof url !== "string") {
      return FALLBACK_IMAGE;
    }
    const trimmed = url.trim();
    if (!trimmed || /[\u0000-\u001F\u007F\s"'<>]/.test(trimmed)) {
      return FALLBACK_IMAGE;
    }
    if (trimmed.startsWith("./")) {
      return trimmed;
    }
    if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
      return trimmed;
    }
    if (/^https?:\/\//i.test(trimmed)) {
      try {
        const parsed = new URL(trimmed);
        if ((parsed.protocol === "https:" || parsed.protocol === "http:") && parsed.hostname) {
          return trimmed;
        }
      } catch (_err) {
        return FALLBACK_IMAGE;
      }
    }
    return FALLBACK_IMAGE;
  }

  function mapRowToBox(row) {
    const r = row && typeof row === "object" ? row : {};
    return {
      id: toStringSafe(r.id),
      name: toStringSafe(r.name),
      tier: toStringSafe(r.tier),
      tierLabel: toStringSafe(r.tier_label),
      price: toStringSafe(r.price),
      vat: toStringSafe(r.vat),
      discount: toStringSafe(r.discount),
      dim: toStringSafe(r.dim),
      img: sanitizeImageUrl(r.img),
      summary: toStringSafe(r.summary),
      story: toStringSafe(r.story),
      items: normalizePairs(r.items),
      tiers: normalizePairs(r.tiers),
      isActive: r.is_active !== false,
      sortOrder: parseSortOrder(r.sort_order)
    };
  }

  function mapBoxToRow(box) {
    const b = box && typeof box === "object" ? box : {};
    return {
      id: toStringSafe(b.id).trim(),
      name: toStringSafe(b.name).trim(),
      tier: toStringSafe(b.tier).trim(),
      tier_label: toStringSafe(b.tierLabel).trim(),
      price: toStringSafe(b.price).trim(),
      vat: toStringSafe(b.vat).trim(),
      discount: toStringSafe(b.discount).trim(),
      dim: toStringSafe(b.dim).trim(),
      img: sanitizeImageUrl(b.img),
      summary: toStringSafe(b.summary).trim(),
      story: toStringSafe(b.story).trim(),
      items: normalizePairs(b.items),
      tiers: normalizePairs(b.tiers),
      is_active: b.isActive !== false,
      sort_order: parseSortOrder(b.sortOrder)
    };
  }

  function validateConfigInput(input) {
    const raw = input && typeof input === "object" ? input : {};
    const rawPhone = typeof raw.zaloPhone === "string" ? raw.zaloPhone : "";
    const zaloPhone = rawPhone.replace(/[\s.-]+/g, "");
    const hotlineDisplay = typeof raw.hotlineDisplay === "string" ? raw.hotlineDisplay.trim() : "";
    const errors = [];

    if (!/^[0-9]{8,15}$/.test(zaloPhone)) {
      errors.push("Số Zalo phải gồm 8–15 chữ số (chỉ chứa chữ số 0–9).");
    }
    if (!hotlineDisplay) {
      errors.push("Vui lòng nhập số hotline hiển thị.");
    }

    return {
      ok: errors.length === 0,
      errors: errors,
      value: {
        zaloPhone: zaloPhone,
        hotlineDisplay: hotlineDisplay
      }
    };
  }

  function validateBoxInput(input) {
    const raw = input && typeof input === "object" ? input : {};
    const id = typeof raw.id === "string" ? raw.id.trim() : "";
    const name = typeof raw.name === "string" ? raw.name.trim() : "";
    const tier = typeof raw.tier === "string" ? raw.tier.trim() : "";
    const price = typeof raw.price === "string" ? raw.price.trim() : "";
    const errors = [];

    if (!id) {
      errors.push("Vui lòng nhập mã hộp (ví dụ: AT-01).");
    } else if (!/^[A-Za-z0-9_-]{2,32}$/.test(id)) {
      errors.push("Mã hộp chỉ gồm 2–32 ký tự chữ cái không dấu, số, dấu gạch ngang (-) hoặc gạch dưới (_).");
    }

    if (!name) {
      errors.push("Vui lòng nhập tên hộp quà.");
    }

    if (ALLOWED_TIERS.indexOf(tier) === -1) {
      errors.push("Phân khúc không hợp lệ (chỉ chấp nhận: staff, partner, vip).");
    }

    if (!price) {
      errors.push("Vui lòng nhập giá hiển thị cho hộp quà.");
    }

    return {
      ok: errors.length === 0,
      errors: errors
    };
  }

  function validateImageFile(file) {
    if (!file || typeof file !== "object") {
      return { ok: false, error: "Vui lòng chọn tệp ảnh hợp lệ." };
    }
    if (typeof file.type !== "string" || ALLOWED_IMAGE_TYPES.indexOf(file.type) === -1) {
      return { ok: false, error: "Định dạng ảnh không được hỗ trợ. Chỉ chấp nhận JPG, PNG hoặc WebP." };
    }
    if (typeof file.size !== "number" || !Number.isFinite(file.size) || file.size <= 0) {
      return { ok: false, error: "Tệp ảnh rỗng hoặc kích thước không hợp lệ." };
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return { ok: false, error: "Dung lượng ảnh vượt quá giới hạn 5 MB." };
    }
    return { ok: true, error: null };
  }

  function buildStoragePath(boxId, filename, nowMs) {
    const rawId = toStringSafe(boxId)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .replace(/[^A-Za-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64);

    const safeBoxId = rawId || "box";

    const rawName = toStringSafe(filename).trim();
    const baseName = rawName.split(/[\\/]/).pop() || "";
    const extMatch = baseName.match(/\.([A-Za-z0-9]+)$/);
    const rawExt = extMatch ? extMatch[1].toLowerCase() : "";
    const ext = ALLOWED_IMAGE_EXTS.indexOf(rawExt) !== -1 ? rawExt : "webp";

    const parsedNow = nowMs === null || nowMs === undefined || nowMs === "" ? NaN : Number(nowMs);
    const timestamp = Number.isFinite(parsedNow) && parsedNow >= 0 ? Math.floor(parsedNow) : Date.now();

    return safeBoxId + "-" + timestamp + "." + ext;
  }

  return {
    DEFAULT_CONFIG: DEFAULT_CONFIG,
    DEFAULT_BOXES: DEFAULT_BOXES,
    FALLBACK_IMAGE: FALLBACK_IMAGE,
    MAX_IMAGE_BYTES: MAX_IMAGE_BYTES,
    ALLOWED_IMAGE_TYPES: ALLOWED_IMAGE_TYPES,
    isSupabaseConfigured: isSupabaseConfigured,
    escapeHtml: escapeHtml,
    sanitizeImageUrl: sanitizeImageUrl,
    mapRowToBox: mapRowToBox,
    mapBoxToRow: mapBoxToRow,
    validateConfigInput: validateConfigInput,
    validateBoxInput: validateBoxInput,
    validateImageFile: validateImageFile,
    buildStoragePath: buildStoragePath
  };
});
