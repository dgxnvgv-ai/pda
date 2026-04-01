#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline/promises");
const { stdin, stdout } = require("node:process");
const { chromium } = require("playwright");

const LOGIN_URL = "https://seller.tiktokglobalshop.com/account/login";
const PRODUCT_MANAGE_URL = "https://seller.tiktokshopglobalselling.com/product/manage";
const DEFAULT_PAGE_SIZE = 50;
const DEFAULT_TAB_ID = "2";
const DEFAULT_SKU_NUMBER = "100";

const PRODUCT_TAB_LABELS = {
  "1": "全部",
  "2": "在售",
  "3": "审核中",
  "4": "需要关注",
  "5": "已下架",
  "6": "草稿",
  "7": "已删除",
  "8": "售罄",
};

const PRODUCT_TAB_ALIASES = {
  all: "1",
  全部: "1",
  on_sale: "2",
  onsale: "2",
  active: "2",
  在售: "2",
  auditing: "3",
  under_review: "3",
  审核中: "3",
  attention: "4",
  need_attention: "4",
  需要关注: "4",
  offline: "5",
  deactivated: "5",
  已下架: "5",
  draft: "6",
  草稿: "6",
  deleted: "7",
  已删除: "7",
  sold_out: "8",
  soldout: "8",
  售罄: "8",
};

const PRODUCT_COLUMNS = [
  "snapshot_at",
  "region",
  "tab_id",
  "tab_label",
  "product_id",
  "product_name",
  "main_image_url",
  "category_path",
  "product_status",
  "audit_status",
  "product_main_status",
  "product_display_status",
  "visible_status",
  "total_sku_count",
  "inactive_sku_count",
  "total_available_stock",
  "total_available_spot_stock",
  "out_of_stock_sku_count",
  "low_stock_sku_count",
  "is_out_of_stock",
  "sale_price_min",
  "sale_price_max",
  "sale_price_display",
  "promotion_price_min",
  "promotion_price_max",
  "promotion_price_display",
  "last_28days_pv",
  "last_28days_order",
  "last_28days_gmv",
  "showcase_bind_count",
  "same_product_count",
  "same_product_regions",
  "seller_skus",
  "promotion_names",
  "first_warehouse_name",
  "first_warehouse_open_quantity",
  "package_weight",
  "package_length",
  "package_width",
  "package_height",
  "create_time",
  "update_time",
];

const SKU_COLUMNS = [
  "snapshot_at",
  "region",
  "tab_id",
  "tab_label",
  "product_id",
  "product_name",
  "sku_id",
  "seller_sku",
  "sku_status",
  "property_values",
  "sale_region",
  "sale_price",
  "sale_price_display",
  "promotion_price",
  "promotion_price_display",
  "total_quantity",
  "available_quantity",
  "open_quantity",
  "warehouse_names",
  "warehouse_ids",
  "stock_alert_type",
  "stock_alert_quantity",
  "pre_order_ship_day",
  "global_sku_id",
  "create_time",
  "promotion_names",
];

function parseArgs(argv) {
  const args = {};
  for (let index = 2; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--help" || token === "-h") {
      args.help = true;
      continue;
    }
    if (!token.startsWith("--")) {
      throw new Error(`Unexpected argument: ${token}`);
    }
    const rawKey = token.slice(2);
    const key = rawKey.replace(/-([a-z])/g, (_, char) => char.toUpperCase());
    const next = argv[index + 1];
    if (!next || next.startsWith("--")) {
      args[key] = true;
      continue;
    }
    args[key] = next;
    index += 1;
  }
  return args;
}

function printHelp() {
  const lines = [
    "Manual TikTok Shop product export script",
    "",
    "Required:",
    "  --region                   站点，例如 PH",
    "",
    "Optional:",
    "  --tab-id                   商品页标签页；支持数字或别名，默认 2/在售",
    "  --product-id               仅保留指定商品 ID",
    "  --keyword                  按商品名 / seller SKU 关键字过滤",
    "  --page-size                每页抓取数量，默认 50",
    "  --merchant-account-hint    账号标识或备注，例如 13380930116",
    "  --preset-name              店铺分类名，例如 Cyberik",
    "  --shop-label               店铺显示名，例如 Philippines (Cyberik.PH)",
    "  --output-dir               输出根目录，默认 output/店铺/站点/product_list/日期/",
    "  --profile-dir              浏览器资料目录；未传时优先复用当前线程或 ../ad 的同名 profile",
    "  --headless                 true/false，默认 false",
    "  --include-raw              是否额外写出原始 products JSON，默认 true",
    "",
    "Examples:",
    "  node scripts/manual_tiktok_shop_product_export.js --preset-name Cyberik --merchant-account-hint Cyberik --region PH",
    "",
    "  node scripts/manual_tiktok_shop_product_export.js --preset-name Cyberik --merchant-account-hint Cyberik --region PH --tab-id all --keyword keyboard",
  ];
  console.log(lines.join("\n"));
}

function requireArg(args, key) {
  const value = args[key];
  if (!value || value === true) {
    throw new Error(`Missing required argument --${key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)}`);
  }
  return String(value);
}

function parseBoolean(value, defaultValue) {
  if (value === undefined) {
    return defaultValue;
  }
  if (typeof value === "boolean") {
    return value;
  }
  const normalized = String(value).trim().toLowerCase();
  if (["1", "true", "yes", "y"].includes(normalized)) {
    return true;
  }
  if (["0", "false", "no", "n"].includes(normalized)) {
    return false;
  }
  throw new Error(`Invalid boolean value: ${value}`);
}

function parsePositiveInteger(value, fieldName, defaultValue) {
  if (value === undefined || value === null || value === "") {
    return defaultValue;
  }
  const numeric = Number.parseInt(String(value), 10);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    throw new Error(`${fieldName} must be a positive integer, got: ${value}`);
  }
  return numeric;
}

function sanitizeSlug(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

function sanitizePathSegment(value, fallback = "default") {
  const normalized = String(value ?? "")
    .normalize("NFKC")
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
    .replace(/\s+/g, " ")
    .replace(/[. ]+$/g, "");
  return normalized || fallback;
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function nowIso() {
  return new Date().toISOString();
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

function formatLocalDate(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function formatLocalStamp(date = new Date()) {
  return `${formatLocalDate(date)}_${pad2(date.getHours())}${pad2(date.getMinutes())}${pad2(date.getSeconds())}`;
}

function formatUnixSeconds(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return "";
  }
  return new Date(numeric * 1000).toISOString();
}

function cleanText(value) {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s*\n+\s*/g, " | ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeCsv(value) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function normalizeTabId(value) {
  const text = String(value ?? "").trim();
  if (!text) {
    return DEFAULT_TAB_ID;
  }
  if (/^\d+$/.test(text)) {
    return text;
  }
  const lowered = text.toLowerCase().replace(/[-\s]+/g, "_");
  const resolved = PRODUCT_TAB_ALIASES[text] || PRODUCT_TAB_ALIASES[lowered];
  if (!resolved) {
    throw new Error(`Unsupported tab id or alias: ${value}`);
  }
  return resolved;
}

function tabLabelFor(tabId) {
  return PRODUCT_TAB_LABELS[String(tabId)] || `tab-${tabId}`;
}

function buildProductManageUrl(region) {
  const url = new URL(PRODUCT_MANAGE_URL);
  url.search = new URLSearchParams([["shop_region", region]]).toString();
  return url.toString();
}

function resolveProfileDir(rawOptions, profileKey) {
  if (rawOptions.profileDir) {
    return path.resolve(String(rawOptions.profileDir));
  }
  const localRoot = path.join(process.cwd(), ".playwright-profile", "tiktok-shop");
  const localProfile = path.join(localRoot, profileKey);
  return localProfile;
}

function buildFilterSuffix(options) {
  const parts = [];
  if (options.productIdFilter) {
    parts.push(`product-${sanitizeSlug(options.productIdFilter)}`);
  }
  if (options.keyword) {
    parts.push(`keyword-${sanitizeSlug(options.keyword).slice(0, 40)}`);
  }
  return parts.length ? `_${parts.join("_")}` : "";
}

function normalizeOptions(rawOptions = {}) {
  const presetName = rawOptions.presetName ? String(rawOptions.presetName).trim() : "";
  const merchantAccountHint = rawOptions.merchantAccountHint
    ? String(rawOptions.merchantAccountHint).trim()
    : (presetName || "目标账号");
  const shopLabel = rawOptions.shopLabel ? String(rawOptions.shopLabel).trim() : "";
  const region = requireArg(rawOptions, "region").trim().toUpperCase();
  const pageSize = parsePositiveInteger(rawOptions.pageSize, "pageSize", DEFAULT_PAGE_SIZE);
  const tabId = normalizeTabId(rawOptions.tabId || rawOptions.tab);
  const includeRaw = parseBoolean(rawOptions.includeRaw, true);
  const productIdFilter = rawOptions.productId ? String(rawOptions.productId).trim() : "";
  const keyword = rawOptions.keyword ? String(rawOptions.keyword).trim() : "";
  const snapshotDate = formatLocalDate();
  const snapshotStamp = formatLocalStamp();
  const outputRoot = path.resolve(
    rawOptions.outputDir
      ? String(rawOptions.outputDir)
      : path.join(process.cwd(), "output")
  );
  const storeFolderName = sanitizePathSegment(
    presetName || shopLabel || merchantAccountHint,
    "default-store"
  );
  const profileKey = sanitizeSlug(
    rawOptions.profileKey
      ? String(rawOptions.profileKey)
      : (presetName || `${merchantAccountHint}_${region}_${shopLabel || "default"}`)
  ) || "default";

  const options = {
    presetName,
    merchantAccountHint,
    shopLabel,
    region,
    tabId,
    tabLabel: tabLabelFor(tabId),
    productIdFilter,
    keyword,
    pageSize,
    headless: parseBoolean(rawOptions.headless, false),
    includeRaw,
    snapshotDate,
    snapshotStamp,
    outputBase: path.join(
      outputRoot,
      storeFolderName,
      sanitizePathSegment(region, "unknown-region"),
      "product_list",
      sanitizePathSegment(snapshotDate, "unknown-date")
    ),
    fileStem: `${snapshotStamp}_tab-${sanitizePathSegment(tabId, "0")}${buildFilterSuffix({
      productIdFilter,
      keyword,
    })}_products`,
    profileKey,
  };

  options.profileDir = resolveProfileDir(rawOptions, options.profileKey);
  return options;
}

function createHooks(hooks = {}) {
  const log = (level, message) => {
    if (hooks.log) {
      hooks.log(level, message);
      return;
    }
    if (level === "error") {
      console.error(message);
      return;
    }
    if (level === "warn") {
      console.warn(message);
      return;
    }
    console.log(message);
  };

  return {
    log,
    info(message) {
      log("info", message);
    },
    warn(message) {
      log("warn", message);
    },
    error(message) {
      log("error", message);
    },
    setPhase(phase, extra = {}) {
      if (hooks.setPhase) {
        hooks.setPhase(phase, extra);
      }
    },
    setProgress(progress) {
      if (hooks.setProgress) {
        hooks.setProgress(progress);
      }
    },
    async awaitUserConfirmation(message, details = {}) {
      if (hooks.awaitUserConfirmation) {
        return hooks.awaitUserConfirmation(message, details);
      }
      throw new Error("awaitUserConfirmation hook is not configured");
    },
  };
}

async function openWithLoginRecovery(page, targetUrl, options, runtimeHooks) {
  const accountLabel = options.merchantAccountHint || options.presetName || "目标账号";
  const targetSummary = `站点 ${options.region} / 商品页标签 ${options.tabLabel}`;

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    runtimeHooks.info(`按当前店铺登录态直达商品管理页: ${targetSummary}`);
    runtimeHooks.info(`目标页面: ${targetUrl}`);
    await page.goto(targetUrl, { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});

    if (!page.url().includes("/account/login")) {
      return;
    }

    if (attempt === 2) {
      break;
    }

    runtimeHooks.setPhase("waiting_for_login", { loginUrl: LOGIN_URL, targetUrl });
    await runtimeHooks.awaitUserConfirmation(
      [
        "当前登录态失效，脚本已经直跳商品管理页，但页面要求重新登录：",
        `1. 登录账号 ${accountLabel}`,
        "2. 如果该账号下有多个店铺，确认当前页面顶部已切到这次要抓取的店铺",
        `3. 确认页面站点是 ${options.region}`,
        "4. 登录完成后回到抓取台点击“我已完成，继续”",
      ].join("\n"),
      { type: "login" }
    );
    runtimeHooks.setPhase("resolving_context", { targetUrl });
  }

  throw new Error("Login required, but the page still redirected to /account/login after retry.");
}

function assertOnExpectedProductPage(currentUrl, options) {
  let parsed;
  try {
    parsed = new URL(currentUrl);
  } catch (error) {
    throw new Error(`目标商品页校验失败，当前 URL 无法解析：${currentUrl}`);
  }

  const expectedPath = "/product/manage";
  const currentRegion = parsed.searchParams.get("shop_region") || "";
  if (parsed.pathname !== expectedPath || currentRegion !== String(options.region)) {
    throw new Error(
      [
        "当前店铺没有停留在指定商品管理页，已阻止抓取。",
        `期望：${expectedPath}?shop_region=${options.region}`,
        `实际：${currentUrl}`,
        "这通常表示当前选择的店铺/站点不正确，或者平台已把你重定向到其他页面。",
      ].join("\n")
    );
  }
}

function readTabCountsFromResponse(json) {
  if (!json || json.code !== 0 || !Array.isArray(json.data)) {
    return [];
  }
  return json.data.map((item) => ({
    tabId: String(item.tab_id ?? ""),
    tabLabel: tabLabelFor(item.tab_id),
    count: Number(item.count ?? 0),
  }));
}

async function openProductManageAndResolveContext(page, options, runtimeHooks) {
  const manageUrl = buildProductManageUrl(options.region);
  const contextInfo = {
    oecSellerId: "",
    sellerId: "",
    listRequestUrl: "",
    tabCounts: [],
  };

  const tryExtractFromUrl = (urlString) => {
    try {
      const parsed = new URL(urlString);
      if (parsed.pathname.endsWith("/api/v1/product/local/products/list")) {
        if (!contextInfo.listRequestUrl) {
          contextInfo.listRequestUrl = urlString;
        }
        const oecSellerId = parsed.searchParams.get("oec_seller_id");
        const sellerId = parsed.searchParams.get("seller_id");
        if (!contextInfo.oecSellerId && oecSellerId) {
          contextInfo.oecSellerId = oecSellerId;
        }
        if (!contextInfo.sellerId && sellerId) {
          contextInfo.sellerId = sellerId;
        }
      }
    } catch (error) {
      // Ignore malformed URLs emitted by vendor scripts.
    }
  };

  const onRequest = (request) => {
    tryExtractFromUrl(request.url());
  };

  const onResponse = async (response) => {
    const url = response.url();
    tryExtractFromUrl(url);
    if (contextInfo.tabCounts.length === 0 && url.includes("/api/v1/product/tab/count/get")) {
      try {
        const json = await response.json();
        contextInfo.tabCounts = readTabCountsFromResponse(json);
      } catch (error) {
        runtimeHooks.warn(`读取 tab count 响应失败: ${String(error)}`);
      }
    }
  };

  page.on("request", onRequest);
  page.on("response", onResponse);

  runtimeHooks.setPhase("resolving_context", { manageUrl });
  try {
    await openWithLoginRecovery(page, manageUrl, options, runtimeHooks);
    assertOnExpectedProductPage(page.url(), options);

    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      if (contextInfo.listRequestUrl && contextInfo.oecSellerId && contextInfo.sellerId) {
        break;
      }
      await sleep(250);
    }
  } finally {
    page.off("request", onRequest);
    page.off("response", onResponse);
  }

  if (!contextInfo.listRequestUrl || !contextInfo.oecSellerId || !contextInfo.sellerId) {
    throw new Error("Could not resolve product list request context. Open the correct product manage page and retry.");
  }

  return contextInfo;
}

function buildUnsignedUrl(templateUrl, pathnameOverride = "") {
  const parsed = new URL(templateUrl);
  if (pathnameOverride) {
    parsed.pathname = pathnameOverride;
  }
  parsed.searchParams.delete("msToken");
  parsed.searchParams.delete("X-Bogus");
  parsed.searchParams.delete("X-Gnarly");
  return parsed;
}

function buildProductListRequestUrl(templateUrl, options, pageNumber) {
  const parsed = buildUnsignedUrl(templateUrl);
  parsed.searchParams.set("page_number", String(pageNumber));
  parsed.searchParams.set("page_size", String(options.pageSize));
  parsed.searchParams.set("tab_id", String(options.tabId));
  parsed.searchParams.set("sku_number", DEFAULT_SKU_NUMBER);
  parsed.searchParams.set("same_product_page_size", "3");
  parsed.searchParams.set("is_need_target_stock", "true");
  parsed.searchParams.set("product_sort_fields", "3");
  parsed.searchParams.set("product_sort_types", "0");
  return parsed.toString();
}

function buildTabCountRequestUrl(templateUrl) {
  const parsed = buildUnsignedUrl(templateUrl, "/api/v1/product/tab/count/get");
  [
    "page_number",
    "page_size",
    "sku_number",
    "same_product_page_size",
    "is_need_target_stock",
    "product_sort_fields",
    "product_sort_types",
    "tab_id",
  ].forEach((key) => parsed.searchParams.delete(key));
  return parsed.toString();
}

async function fetchProductListPage(api, templateUrl, options, pageNumber) {
  const requestUrl = buildProductListRequestUrl(templateUrl, options, pageNumber);
  let lastError = null;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await api.get(requestUrl);
      if (response.status() !== 200) {
        throw new Error(`HTTP ${response.status()}`);
      }
      const json = await response.json();
      if (json.code !== 0) {
        throw new Error(`API code ${json.code}: ${json.message || ""}`.trim());
      }
      return json;
    } catch (error) {
      lastError = error;
      await sleep(250 * attempt);
    }
  }

  throw lastError || new Error(`Failed to fetch product list page ${pageNumber}`);
}

async function fetchTabCounts(api, templateUrl) {
  const requestUrl = buildTabCountRequestUrl(templateUrl);
  const response = await api.get(requestUrl);
  if (response.status() !== 200) {
    throw new Error(`HTTP ${response.status()}`);
  }
  const json = await response.json();
  if (json.code !== 0) {
    throw new Error(`API code ${json.code}: ${json.message || ""}`.trim());
  }
  return readTabCountsFromResponse(json);
}

function getFirstImageUrl(product) {
  return cleanText(product?.image?.url_list?.[0] || product?.image?.thumb_url_list?.[0] || "");
}

function joinValues(values, separator = " | ") {
  return values.filter(Boolean).join(separator);
}

function getVisibleStatusSummary(product) {
  if (!product?.visible_status?.reasons?.length) {
    return "";
  }
  return joinValues(
    product.visible_status.reasons.map((item) => cleanText(item?.name || item?.key || "")),
    " / "
  );
}

function getCategoryPath(product) {
  return joinValues((product?.categories || []).map((item) => cleanText(item?.name || "")), " > ");
}

function getPromotionNames(product) {
  return joinValues((product?.effective_promotions || product?.promotion_infos || []).map((item) => cleanText(item?.promotion_name || "")));
}

function getSellerSkus(product) {
  return joinValues((product?.skus || []).map((item) => cleanText(item?.seller_sku || "")));
}

function getSameProductRegions(product) {
  return joinValues(
    (product?.same_product_info_list || []).map((item) => {
      const regionCode = cleanText(item?.region?.code || "");
      const displayStatus = item?.product_status_view?.product_display_status;
      return regionCode ? `${regionCode}:${displayStatus ?? ""}` : "";
    })
  );
}

function getFirstWarehouseInfo(product) {
  for (const sku of product?.skus || []) {
    for (const quantity of sku?.quantities || []) {
      if (quantity?.warehouse?.name) {
        return {
          name: cleanText(quantity.warehouse.name),
          openQuantity: quantity.open_quantity ?? "",
        };
      }
    }
  }
  return { name: "", openQuantity: "" };
}

function transformProduct(product, options) {
  const priceRange = product?.price_range || {};
  const firstWarehouse = getFirstWarehouseInfo(product);
  const salePriceDisplay = [priceRange.min_sale_price_display, priceRange.max_sale_price_display]
    .filter(Boolean)
    .filter((value, index, values) => values.indexOf(value) === index)
    .join(" - ");
  const promotionPriceDisplay = [priceRange.min_promotion_price_display, priceRange.max_promotion_price_display]
    .filter(Boolean)
    .filter((value, index, values) => values.indexOf(value) === index)
    .join(" - ");

  return {
    snapshot_at: nowIso(),
    region: options.region,
    tab_id: String(options.tabId),
    tab_label: options.tabLabel,
    product_id: String(product?.product_id ?? ""),
    product_name: cleanText(product?.product_name),
    main_image_url: getFirstImageUrl(product),
    category_path: getCategoryPath(product),
    product_status: product?.product_status ?? "",
    audit_status: product?.audit_status ?? "",
    product_main_status: product?.product_status_view?.product_main_status ?? "",
    product_display_status: product?.product_status_view?.product_display_status ?? "",
    visible_status: getVisibleStatusSummary(product),
    total_sku_count: product?.total_sku_count ?? "",
    inactive_sku_count: product?.inactive_sku_count ?? "",
    total_available_stock: product?.total_available_stock ?? "",
    total_available_spot_stock: product?.total_available_spot_stock ?? "",
    out_of_stock_sku_count: product?.product_low_stock?.out_of_stock_sku_count ?? "",
    low_stock_sku_count: product?.product_low_stock?.low_stock_sku_count ?? "",
    is_out_of_stock: Boolean(product?.is_out_of_stock),
    sale_price_min: priceRange.min_sale_price ?? "",
    sale_price_max: priceRange.max_sale_price ?? "",
    sale_price_display: salePriceDisplay,
    promotion_price_min: priceRange.min_promotion_price ?? "",
    promotion_price_max: priceRange.max_promotion_price ?? "",
    promotion_price_display: promotionPriceDisplay,
    last_28days_pv: product?.product_performance?.last_28days_pv ?? "",
    last_28days_order: product?.product_performance?.last_28days_order ?? "",
    last_28days_gmv: cleanText(product?.product_performance?.last_28days_gmv ?? ""),
    showcase_bind_count: product?.showcase_bind_count ?? "",
    same_product_count: product?.same_product_count ?? "",
    same_product_regions: getSameProductRegions(product),
    seller_skus: getSellerSkus(product),
    promotion_names: getPromotionNames(product),
    first_warehouse_name: firstWarehouse.name,
    first_warehouse_open_quantity: firstWarehouse.openQuantity,
    package_weight: product?.package_weight ?? "",
    package_length: product?.package_length ?? "",
    package_width: product?.package_width ?? "",
    package_height: product?.package_height ?? "",
    create_time: formatUnixSeconds(product?.edit_time?.create_time),
    update_time: formatUnixSeconds(product?.edit_time?.update_time),
  };
}

function getSkuProperties(sku) {
  return joinValues(
    (sku?.properties || []).map((item) => {
      const name = cleanText(item?.name || "");
      const value = cleanText(item?.value_name || "");
      return name && value ? `${name}:${value}` : (name || value);
    })
  );
}

function getSkuWarehouseNames(sku) {
  return joinValues((sku?.quantities || []).map((item) => cleanText(item?.warehouse?.name || "")));
}

function getSkuWarehouseIds(sku) {
  return joinValues((sku?.quantities || []).map((item) => cleanText(item?.warehouse_id || "")));
}

function getSkuTotals(sku) {
  const totals = {
    totalQuantity: 0,
    availableQuantity: 0,
    openQuantity: 0,
  };
  let hasValue = false;
  for (const quantity of sku?.quantities || []) {
    if (Number.isFinite(Number(quantity?.total_quantity))) {
      totals.totalQuantity += Number(quantity.total_quantity);
      hasValue = true;
    }
    if (Number.isFinite(Number(quantity?.available_quantity))) {
      totals.availableQuantity += Number(quantity.available_quantity);
      hasValue = true;
    }
    if (Number.isFinite(Number(quantity?.open_quantity))) {
      totals.openQuantity += Number(quantity.open_quantity);
      hasValue = true;
    }
  }
  return hasValue ? totals : {
    totalQuantity: "",
    availableQuantity: "",
    openQuantity: "",
  };
}

function transformSku(product, sku, options) {
  const totals = getSkuTotals(sku);
  return {
    snapshot_at: nowIso(),
    region: options.region,
    tab_id: String(options.tabId),
    tab_label: options.tabLabel,
    product_id: String(product?.product_id ?? ""),
    product_name: cleanText(product?.product_name),
    sku_id: String(sku?.id ?? ""),
    seller_sku: cleanText(sku?.seller_sku),
    sku_status: sku?.sku_status_info?.status ?? "",
    property_values: getSkuProperties(sku),
    sale_region: cleanText(sku?.base_price?.region || ""),
    sale_price: sku?.base_price?.sale_price ?? "",
    sale_price_display: cleanText(sku?.base_price?.sale_price_display || ""),
    promotion_price: sku?.base_price?.promotion_price ?? "",
    promotion_price_display: cleanText(sku?.base_price?.promotion_price_display || ""),
    total_quantity: totals.totalQuantity,
    available_quantity: totals.availableQuantity,
    open_quantity: totals.openQuantity,
    warehouse_names: getSkuWarehouseNames(sku),
    warehouse_ids: getSkuWarehouseIds(sku),
    stock_alert_type: sku?.stock_alert_setting?.stock_alert_type ?? "",
    stock_alert_quantity: sku?.stock_alert_setting?.stock_quantity ?? "",
    pre_order_ship_day: sku?.pre_order_ship_day ?? "",
    global_sku_id: cleanText(sku?.global_sku_id || ""),
    create_time: formatUnixSeconds(sku?.create_time),
    promotion_names: joinValues((sku?.sku_effect_promotions || []).map((item) => cleanText(item?.promotion_name || ""))),
  };
}

function matchesProduct(product, options) {
  if (options.productIdFilter && String(product?.product_id ?? "") !== options.productIdFilter) {
    return false;
  }

  if (!options.keyword) {
    return true;
  }

  const keyword = options.keyword.toLowerCase();
  const fields = [
    cleanText(product?.product_name).toLowerCase(),
    String(product?.product_id ?? "").toLowerCase(),
    ...(product?.skus || []).map((sku) => cleanText(sku?.seller_sku).toLowerCase()),
  ];
  return fields.some((field) => field.includes(keyword));
}

function writeJson(filePath, payload) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
}

function writeCsv(filePath, columns, rows) {
  ensureDir(path.dirname(filePath));
  const lines = [
    columns.join(","),
    ...rows.map((row) => columns.map((column) => escapeCsv(row[column])).join(",")),
  ];
  fs.writeFileSync(filePath, `${lines.join("\n")}\n`, "utf8");
}

async function exportProductReports(context, options, contextInfo, runtimeHooks) {
  const api = context.request;
  ensureDir(options.outputBase);

  runtimeHooks.setPhase("exporting", { currentPage: 1, totalPages: 1 });

  const firstPage = await fetchProductListPage(api, contextInfo.listRequestUrl, options, 1);
  const totalProductCount = Number(firstPage?.data?.total_product_count || 0);
  const apiPageSize = Number(firstPage?.data?.page_size || options.pageSize);
  const totalPages = Math.max(1, Math.ceil(totalProductCount / Math.max(1, apiPageSize)));
  const rawProducts = [...(firstPage?.data?.products || [])];

  runtimeHooks.setProgress({
    currentPage: 1,
    totalPages,
    currentLabel: `1/${totalPages}`,
  });
  runtimeHooks.info(`[PAGE] 1/${totalPages} -> ${rawProducts.length} items`);

  for (let pageNumber = 2; pageNumber <= totalPages; pageNumber += 1) {
    const pageJson = await fetchProductListPage(api, contextInfo.listRequestUrl, options, pageNumber);
    rawProducts.push(...(pageJson?.data?.products || []));
    runtimeHooks.setProgress({
      currentPage: pageNumber,
      totalPages,
      currentLabel: `${pageNumber}/${totalPages}`,
    });
    runtimeHooks.info(`[PAGE] ${pageNumber}/${totalPages} -> accumulated ${rawProducts.length} items`);
  }

  const filteredProducts = rawProducts.filter((product) => matchesProduct(product, options));
  const productRows = filteredProducts.map((product) => transformProduct(product, options));
  const skuRows = filteredProducts.flatMap((product) => (product?.skus || []).map((sku) => transformSku(product, sku, options)));

  let tabCounts = contextInfo.tabCounts;
  if (!tabCounts.length) {
    try {
      tabCounts = await fetchTabCounts(api, contextInfo.listRequestUrl);
    } catch (error) {
      runtimeHooks.warn(`读取标签统计失败: ${String(error)}`);
      tabCounts = [];
    }
  }

  const metadataBase = {
    source: "TikTok Shop Seller Center product manage API",
    exportedAt: nowIso(),
    presetName: options.presetName,
    merchantAccountHint: options.merchantAccountHint,
    shopLabel: options.shopLabel,
    region: options.region,
    tabId: options.tabId,
    tabLabel: options.tabLabel,
    pageSize: options.pageSize,
    productIdFilter: options.productIdFilter,
    keyword: options.keyword,
    oecSellerId: contextInfo.oecSellerId,
    sellerId: contextInfo.sellerId,
    productManageUrl: buildProductManageUrl(options.region),
  };

  const manifestPath = path.join(options.outputBase, `${options.fileStem}_manifest.json`);
  const productJsonPath = path.join(options.outputBase, `${options.fileStem}.json`);
  const productCsvPath = path.join(options.outputBase, `${options.fileStem}.csv`);
  const skuJsonPath = path.join(options.outputBase, `${options.fileStem}_sku.json`);
  const skuCsvPath = path.join(options.outputBase, `${options.fileStem}_sku.csv`);
  const rawJsonPath = path.join(options.outputBase, `${options.fileStem}_raw.json`);

  const productJson = {
    ...metadataBase,
    totalProductCountFromApi: totalProductCount,
    totalProductCountExported: filteredProducts.length,
    totalSkuCountExported: skuRows.length,
    totalPages,
    tabCounts,
    rows: productRows,
  };

  const skuJson = {
    ...metadataBase,
    totalProductCountFromApi: totalProductCount,
    totalProductCountExported: filteredProducts.length,
    totalSkuCountExported: skuRows.length,
    rows: skuRows,
  };

  const rawJson = {
    ...metadataBase,
    totalProductCountFromApi: totalProductCount,
    totalProductCountExported: filteredProducts.length,
    totalSkuCountExported: skuRows.length,
    totalPages,
    tabCounts,
    products: filteredProducts,
  };

  const manifest = {
    ...metadataBase,
    totalProductCountFromApi: totalProductCount,
    totalProductCountFetched: rawProducts.length,
    totalProductCountExported: filteredProducts.length,
    totalSkuCountExported: skuRows.length,
    totalPages,
    tabCounts,
    files: {
      productJsonPath,
      productCsvPath,
      skuJsonPath,
      skuCsvPath,
      rawJsonPath: options.includeRaw ? rawJsonPath : "",
    },
  };

  writeJson(manifestPath, manifest);
  writeJson(productJsonPath, productJson);
  writeCsv(productCsvPath, PRODUCT_COLUMNS, productRows);
  writeJson(skuJsonPath, skuJson);
  writeCsv(skuCsvPath, SKU_COLUMNS, skuRows);
  if (options.includeRaw) {
    writeJson(rawJsonPath, rawJson);
  }

  runtimeHooks.info(`[OK] Exported ${filteredProducts.length} products / ${skuRows.length} skus`);

  return {
    outputBase: options.outputBase,
    manifestPath,
    productJsonPath,
    productCsvPath,
    skuJsonPath,
    skuCsvPath,
    rawJsonPath: options.includeRaw ? rawJsonPath : "",
    totalProductCountFromApi: totalProductCount,
    totalProductCountFetched: rawProducts.length,
    totalProductCountExported: filteredProducts.length,
    totalSkuCountExported: skuRows.length,
    totalPages,
    tabCounts,
  };
}

async function runManualExport(rawOptions, hooks = {}) {
  const options = normalizeOptions(rawOptions);
  const runtimeHooks = createHooks(hooks);
  ensureDir(options.outputBase);
  ensureDir(options.profileDir);

  runtimeHooks.info(`数据输出根目录: ${options.outputBase}`);
  runtimeHooks.info(`浏览器资料目录: ${options.profileDir}`);

  let context;
  try {
    runtimeHooks.setPhase("launching_browser");
    context = await chromium.launchPersistentContext(options.profileDir, {
      headless: options.headless,
      viewport: { width: 1600, height: 1000 },
    });

    const page = context.pages()[0] || await context.newPage();
    const contextInfo = await openProductManageAndResolveContext(page, options, runtimeHooks);
    runtimeHooks.info(`已解析 oec_seller_id=${contextInfo.oecSellerId}, seller_id=${contextInfo.sellerId}`);

    const result = await exportProductReports(context, options, contextInfo, runtimeHooks);
    runtimeHooks.setPhase("completed", result);
    runtimeHooks.info("");
    runtimeHooks.info("抓取完成:");
    runtimeHooks.info(`- tab: ${options.tabLabel} (${options.tabId})`);
    runtimeHooks.info(`- totalProductCountFromApi: ${result.totalProductCountFromApi}`);
    runtimeHooks.info(`- totalProductCountExported: ${result.totalProductCountExported}`);
    runtimeHooks.info(`- totalSkuCountExported: ${result.totalSkuCountExported}`);
    runtimeHooks.info(`- totalPages: ${result.totalPages}`);
    runtimeHooks.info(`- manifest: ${result.manifestPath}`);
    runtimeHooks.info(`- productCsv: ${result.productCsvPath}`);
    runtimeHooks.info(`- skuCsv: ${result.skuCsvPath}`);
    runtimeHooks.info(`- productJson: ${result.productJsonPath}`);
    if (result.rawJsonPath) {
      runtimeHooks.info(`- rawJson: ${result.rawJsonPath}`);
    }
    return { options, contextInfo, ...result };
  } catch (error) {
    runtimeHooks.setPhase("failed", { error: String(error) });
    throw error;
  } finally {
    if (context) {
      await context.close();
    }
  }
}

async function main() {
  const args = parseArgs(process.argv);
  if (args.help) {
    printHelp();
    return;
  }

  const rl = readline.createInterface({ input: stdin, output: stdout });
  const cliHooks = {
    async awaitUserConfirmation(message) {
      console.log("");
      console.log(message);
      await rl.question("按 Enter 继续...");
    },
  };

  try {
    await runManualExport(args, cliHooks);
  } finally {
    rl.close();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.stack || error.message : String(error));
    process.exitCode = 1;
  });
}

module.exports = {
  buildProductManageUrl,
  normalizeOptions,
  parseArgs,
  printHelp,
  runManualExport,
  tabLabelFor,
};

