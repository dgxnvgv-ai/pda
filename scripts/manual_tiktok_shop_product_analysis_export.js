#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline/promises");
const { stdin, stdout } = require("node:process");
const { chromium } = require("playwright");

const LOGIN_URL = "https://seller.tiktokglobalshop.com/account/login";
const PRODUCT_ANALYSIS_LIST_URL = "https://seller.tiktokshopglobalselling.com/compass/product-analysis";
const PRODUCT_ANALYSIS_DETAIL_URL = "https://seller.tiktokshopglobalselling.com/compass/product-analysis/detail";
const PRODUCT_MANAGE_URL = "https://seller.tiktokshopglobalselling.com/product/manage";
const DEFAULT_PAGE_SIZE = 50;
const PRODUCT_MANAGE_ALL_TAB_ID = "1";
const PRODUCT_MANAGE_SKU_NUMBER = "100";
const PRODUCT_MANAGE_LIST_PATH = "/api/v1/product/local/products/list";

const ANALYSIS_ENDPOINTS = {
  productList: "/api/v2/insights/seller/ttp/product/list",
  coreStats: "/api/v2/insights/seller/ttp/product/core/stats",
  review: "/api/v2/insights/seller/ttp/product/review",
  reversedStats: "/api/v2/insights/seller/ttp/product/reversed/stats",
  creatorList: "/api/v2/insights/seller/ttp/product/creator/list",
  contentList: "/api/v2/insights/seller/ttp/product/content/list",
  skuList: "/api/v2/insights/seller/ttp/product/sku/list",
  skuCountByStockStatus: "/api/v2/insights/seller/ttp/product/sku/count_by_stock_status",
  inventory: "/api/v2/insights/seller/ttp/product/inventory",
  priceTracking: "/api/v2/insights/seller/ttp/product/price/tracking",
  optimisation: "/api/v2/insights/seller/ttp/product/optimisation",
};

const SALES_STAT_FIELDS = [
  "gmv",
  "order_cnt",
  "unit_sold_cnt",
];

const MALL_TRAFFIC_FIELDS = [
  "impression_cnt",
  "pv",
  "buyer_cnt",
  "shop_tab_listing_impression_cnt",
  "shop_tab_pv",
  "shop_tab_uv",
  "shop_tab_product_buyer_cnt",
  "shop_tab_ctr",
  "shop_tab_cvr",
  "live_listing_impression_cnt",
  "live_pv",
  "live_buyer_cnt",
  "live_gmv",
  "live_unit_sold_cnt",
  "video_listing_impression_cnt",
  "video_pv",
  "video_buyer_cnt",
  "video_gmv",
  "video_unit_sold_cnt",
  "product_card_listing_impression_cnt",
  "product_card_pv",
  "product_card_buyer_cnt",
  "product_card_gmv",
  "product_card_unit_sold_cnt",
];

const SALES_PREFERRED_COLUMNS = [
  "target_date",
  "region",
  "product_id",
  "product_name",
  "product_status",
  "current_sales_gmv_amount_formatted",
  "current_sales_gmv_amount_delimited",
  "current_sales_gmv_amount",
  "current_sales_gmv_currency_code",
  "current_sales_gmv_currency_symbol",
  "current_sales_order_cnt",
  "current_sales_unit_sold_cnt",
  "previous_sales_gmv_amount_formatted",
  "previous_sales_gmv_amount_delimited",
  "previous_sales_gmv_amount",
  "previous_sales_gmv_currency_code",
  "previous_sales_gmv_currency_symbol",
  "previous_sales_order_cnt",
  "previous_sales_unit_sold_cnt",
];

const MALL_TRAFFIC_PREFERRED_COLUMNS = [
  "target_date",
  "region",
  "product_id",
  "product_name",
  "product_status",
  "current_traffic_impression_cnt",
  "current_traffic_pv",
  "current_traffic_buyer_cnt",
  "current_traffic_shop_tab_listing_impression_cnt",
  "current_traffic_shop_tab_pv",
  "current_traffic_shop_tab_uv",
  "current_traffic_shop_tab_product_buyer_cnt",
  "current_traffic_shop_tab_ctr",
  "current_traffic_shop_tab_cvr",
  "current_traffic_live_listing_impression_cnt",
  "current_traffic_live_pv",
  "current_traffic_live_buyer_cnt",
  "current_traffic_live_gmv_amount_formatted",
  "current_traffic_live_gmv_amount_delimited",
  "current_traffic_live_gmv_amount",
  "current_traffic_live_gmv_currency_code",
  "current_traffic_live_gmv_currency_symbol",
  "current_traffic_live_unit_sold_cnt",
  "current_traffic_video_listing_impression_cnt",
  "current_traffic_video_pv",
  "current_traffic_video_buyer_cnt",
  "current_traffic_video_gmv_amount_formatted",
  "current_traffic_video_gmv_amount_delimited",
  "current_traffic_video_gmv_amount",
  "current_traffic_video_gmv_currency_code",
  "current_traffic_video_gmv_currency_symbol",
  "current_traffic_video_unit_sold_cnt",
  "current_traffic_product_card_listing_impression_cnt",
  "current_traffic_product_card_pv",
  "current_traffic_product_card_buyer_cnt",
  "current_traffic_product_card_gmv_amount_formatted",
  "current_traffic_product_card_gmv_amount_delimited",
  "current_traffic_product_card_gmv_amount",
  "current_traffic_product_card_gmv_currency_code",
  "current_traffic_product_card_gmv_currency_symbol",
  "current_traffic_product_card_unit_sold_cnt",
  "previous_traffic_impression_cnt",
  "previous_traffic_pv",
  "previous_traffic_buyer_cnt",
  "previous_traffic_shop_tab_listing_impression_cnt",
  "previous_traffic_shop_tab_pv",
  "previous_traffic_shop_tab_uv",
  "previous_traffic_shop_tab_product_buyer_cnt",
  "previous_traffic_shop_tab_ctr",
  "previous_traffic_shop_tab_cvr",
  "previous_traffic_live_listing_impression_cnt",
  "previous_traffic_live_pv",
  "previous_traffic_live_buyer_cnt",
  "previous_traffic_live_gmv_amount_formatted",
  "previous_traffic_live_gmv_amount_delimited",
  "previous_traffic_live_gmv_amount",
  "previous_traffic_live_gmv_currency_code",
  "previous_traffic_live_gmv_currency_symbol",
  "previous_traffic_live_unit_sold_cnt",
  "previous_traffic_video_listing_impression_cnt",
  "previous_traffic_video_pv",
  "previous_traffic_video_buyer_cnt",
  "previous_traffic_video_gmv_amount_formatted",
  "previous_traffic_video_gmv_amount_delimited",
  "previous_traffic_video_gmv_amount",
  "previous_traffic_video_gmv_currency_code",
  "previous_traffic_video_gmv_currency_symbol",
  "previous_traffic_video_unit_sold_cnt",
  "previous_traffic_product_card_listing_impression_cnt",
  "previous_traffic_product_card_pv",
  "previous_traffic_product_card_buyer_cnt",
  "previous_traffic_product_card_gmv_amount_formatted",
  "previous_traffic_product_card_gmv_amount_delimited",
  "previous_traffic_product_card_gmv_amount",
  "previous_traffic_product_card_gmv_currency_code",
  "previous_traffic_product_card_gmv_currency_symbol",
  "previous_traffic_product_card_unit_sold_cnt",
];

const PRODUCT_LIST_METRIC_FIELDS = [
  "gmv",
  "order_cnt",
  "pv",
  "impression_cnt",
  "unit_sold_cnt",
  "buyer_cnt",
  "product_stock_status",
  "shop_tab_listing_impression_cnt",
  "shop_tab_pv",
  "shop_tab_uv",
  "shop_tab_buyer_cnt",
  "shop_tab_cvr",
  "shop_tab_ctr",
  "shop_tab_gmv",
  "shop_tab_unit_sold_cnt",
  "live_listing_impression_cnt",
  "live_pv",
  "live_uv",
  "live_buyer_cnt",
  "live_cvr",
  "live_ctr",
  "live_gmv",
  "live_unit_sold_cnt",
  "live_order_cnt",
  "video_listing_impression_cnt",
  "video_pv",
  "video_uv",
  "video_buyer_cnt",
  "video_cvr",
  "video_ctr",
  "video_gmv",
  "video_unit_sold_cnt",
  "video_order_cnt",
  "product_card_listing_impression_cnt",
  "product_card_pv",
  "product_card_uv",
  "product_card_buyer_cnt",
  "product_card_cvr",
  "product_card_ctr",
  "product_card_gmv",
  "product_card_unit_sold_cnt",
  "product_card_order_cnt",
];

const PRODUCT_LIST_PREFERRED_COLUMNS = [
  "target_date",
  "region",
  "product_id",
  "product_name",
  "product_status",
  "product_status_label",
  "inventory_cnt",
  "gmv_amount_formatted",
  "gmv_amount_delimited",
  "gmv_amount",
  "gmv_currency_code",
  "gmv_currency_symbol",
  "unit_sold_cnt",
  "order_cnt",
  "buyer_cnt",
  "shop_tab_gmv_amount_formatted",
  "shop_tab_gmv_amount_delimited",
  "shop_tab_gmv_amount",
  "shop_tab_gmv_currency_code",
  "shop_tab_gmv_currency_symbol",
  "shop_tab_unit_sold_cnt",
  "shop_tab_listing_impression_cnt",
  "shop_tab_pv",
  "shop_tab_uv",
  "shop_tab_buyer_cnt",
  "shop_tab_ctr",
  "shop_tab_cvr",
  "live_gmv_amount_formatted",
  "live_gmv_amount_delimited",
  "live_gmv_amount",
  "live_gmv_currency_code",
  "live_gmv_currency_symbol",
  "live_unit_sold_cnt",
  "live_order_cnt",
  "live_listing_impression_cnt",
  "live_pv",
  "live_uv",
  "live_buyer_cnt",
  "live_ctr",
  "live_cvr",
  "video_gmv_amount_formatted",
  "video_gmv_amount_delimited",
  "video_gmv_amount",
  "video_gmv_currency_code",
  "video_gmv_currency_symbol",
  "video_unit_sold_cnt",
  "video_order_cnt",
  "video_listing_impression_cnt",
  "video_pv",
  "video_uv",
  "video_buyer_cnt",
  "video_ctr",
  "video_cvr",
  "product_card_gmv_amount_formatted",
  "product_card_gmv_amount_delimited",
  "product_card_gmv_amount",
  "product_card_gmv_currency_code",
  "product_card_gmv_currency_symbol",
  "product_card_unit_sold_cnt",
  "product_card_order_cnt",
  "product_card_listing_impression_cnt",
  "product_card_pv",
  "product_card_uv",
  "product_card_buyer_cnt",
  "product_card_ctr",
  "product_card_cvr",
  "product_stock_status",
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
    "Manual TikTok Shop product analysis export script",
    "",
    "Required:",
    "  --region                   站点，例如 PH",
    "  --product-id               商品 ID",
    "",
    "Optional:",
    "  --start-date               开始日期，YYYY-MM-DD，默认今天",
    "  --end-date                 结束日期，YYYY-MM-DD；不传则与开始日期相同",
    "  --page-size                榜单/列表每页抓取数量，默认 50",
    "  --merchant-account-hint    账号标识或备注，例如 13380930116",
    "  --preset-name              店铺分类名，例如 Cyberik",
    "  --shop-label               店铺显示名，例如 Philippines (Cyberik.PH)",
    "  --output-dir               输出根目录，默认 output/店铺/站点/product_analysis/",
    "  --profile-dir              浏览器资料目录；未传时优先复用当前线程或 ../ad 的同名 profile",
    "  --headless                 true/false，默认 false",
    "  --include-raw              是否额外写出 raw JSON，默认 true",
    "",
    "Examples:",
    "  node scripts/manual_tiktok_shop_product_analysis_export.js --preset-name Cyberik --merchant-account-hint Cyberik --region PH --product-id 1733027306646505294 --start-date 2026-03-03",
    "",
    "  node scripts/manual_tiktok_shop_product_analysis_export.js --preset-name Cyberik --merchant-account-hint Cyberik --region PH --product-id 1733027306646505294 --start-date 2026-03-01 --end-date 2026-03-07",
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

function parseDateInput(value, fieldName) {
  const text = String(value || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw new Error(`${fieldName} must be in YYYY-MM-DD format, got: ${value}`);
  }
  const parsed = new Date(`${text}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid ${fieldName}: ${value}`);
  }
  return text;
}

function addDays(dateString, days) {
  const parsed = new Date(`${dateString}T00:00:00`);
  parsed.setDate(parsed.getDate() + days);
  return formatLocalDate(parsed);
}

function enumerateDates(startDate, endDate) {
  const dates = [];
  let cursor = startDate;
  while (cursor <= endDate) {
    dates.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return dates;
}

function escapeCsv(value) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function resolveProfileDir(rawOptions, profileKey) {
  if (rawOptions.profileDir) {
    return path.resolve(String(rawOptions.profileDir));
  }
  const localRoot = path.join(process.cwd(), ".playwright-profile", "tiktok-shop");
  const localProfile = path.join(localRoot, profileKey);
  return localProfile;
}

function deepClone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function buildAnalysisDetailUrl(region, productId, dateString) {
  const url = new URL(PRODUCT_ANALYSIS_DETAIL_URL);
  url.search = new URLSearchParams({
    id: String(productId),
    from: "product-analysis",
    timeRange: `${dateString}|${dateString}`,
    dateRangeKey: "customized",
    shop_region: region,
  }).toString();
  return url.toString();
}

function buildAnalysisListUrl(region, dateString) {
  const url = new URL(PRODUCT_ANALYSIS_LIST_URL);
  url.search = new URLSearchParams({
    shop_region: region,
    timeRange: `${dateString}|${dateString}`,
    dateRangeKey: "customized",
  }).toString();
  return url.toString();
}

function buildProductManageUrl(region) {
  const url = new URL(PRODUCT_MANAGE_URL);
  url.search = new URLSearchParams({
    shop_region: region,
  }).toString();
  return url.toString();
}

function buildRequestHeaders(region) {
  return {
    "content-type": "application/json",
    origin: "https://seller.tiktokshopglobalselling.com",
    referer: "https://seller.tiktokshopglobalselling.com/",
    "x-tt-oec-region": region,
  };
}

function normalizeOptions(rawOptions = {}) {
  const presetName = rawOptions.presetName ? String(rawOptions.presetName).trim() : "";
  const merchantAccountHint = rawOptions.merchantAccountHint
    ? String(rawOptions.merchantAccountHint).trim()
    : (presetName || "目标账号");
  const shopLabel = rawOptions.shopLabel ? String(rawOptions.shopLabel).trim() : "";
  const region = requireArg(rawOptions, "region").trim().toUpperCase();
  const productId = requireArg(rawOptions, "productId").trim();
  const startDate = parseDateInput(rawOptions.startDate || formatLocalDate(), "startDate");
  const endDate = parseDateInput(rawOptions.endDate || startDate, "endDate");
  if (endDate < startDate) {
    throw new Error(`endDate must be on or after startDate: ${startDate} -> ${endDate}`);
  }
  const pageSize = parsePositiveInteger(rawOptions.pageSize, "pageSize", DEFAULT_PAGE_SIZE);
  const includeRaw = parseBoolean(rawOptions.includeRaw, true);
  const snapshotDate = formatLocalDate();
  const snapshotStamp = formatLocalStamp();
  const outputRoot = path.resolve(rawOptions.outputDir ? String(rawOptions.outputDir) : path.join(process.cwd(), "output"));
  const storeFolderName = sanitizePathSegment(presetName || shopLabel || merchantAccountHint, "default-store");
  const profileKey = sanitizeSlug(
    rawOptions.profileKey
      ? String(rawOptions.profileKey)
      : (presetName || `${merchantAccountHint}_${region}_${shopLabel || "default"}`)
  ) || "default";
  const rangeLabel = startDate === endDate ? startDate : `${startDate}_to_${endDate}`;

  return {
    presetName,
    merchantAccountHint,
    shopLabel,
    region,
    productId,
    startDate,
    endDate,
    targetDates: enumerateDates(startDate, endDate),
    pageSize,
    headless: parseBoolean(rawOptions.headless, false),
    includeRaw,
    snapshotDate,
    snapshotStamp,
    rangeLabel,
    outputBase: path.join(
      outputRoot,
      storeFolderName,
      sanitizePathSegment(region, "unknown-region"),
      sanitizePathSegment(productId, "unknown-product")
    ),
    profileKey,
    profileDir: resolveProfileDir(rawOptions, profileKey),
  };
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

function rollingWindow(startOffsetDays, endOffsetDays = 1) {
  const today = formatLocalDate();
  const end = addDays(today, -endOffsetDays);
  const start = addDays(end, -startOffsetDays);
  return { start, end };
}

function buildTimeDescriptor(dateString, withPreviousPeriod = false) {
  const descriptor = {
    start: dateString,
    end: addDays(dateString, 1),
  };
  if (withPreviousPeriod) {
    descriptor.with_previous_period = true;
  }
  return descriptor;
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

function decodeBase64Url(text) {
  const normalized = String(text || "")
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  return Buffer.from(padded, "base64").toString("utf8");
}

function parseUnifiedSellerToken(tokenValue) {
  if (!tokenValue) {
    return [];
  }
  const parts = String(tokenValue).split(".");
  if (parts.length < 2) {
    return [];
  }
  const rawPayload = decodeBase64Url(parts[1]);
  const sanitizedPayload = rawPayload
    .replace(/"UserID":(\d+)/g, '"UserID":"$1"')
    .replace(/"SellerID":(\d+)/g, '"SellerID":"$1"')
    .replace(/"IMShopID":(\d+)/g, '"IMShopID":"$1"')
    .replace(/"IMCustomerServiceID":(\d+)/g, '"IMCustomerServiceID":"$1"')
    .replace(/"GlobalSellerSellerID":(\d+)/g, '"GlobalSellerSellerID":"$1"');
  const parsed = JSON.parse(sanitizedPayload);
  const entries = [];
  for (const [globalSellerId, group] of Object.entries(parsed.GlobalSellerMap || {})) {
    for (const seller of group.Sellers || []) {
      entries.push({
        globalSellerId: String(globalSellerId),
        sellerId: String(seller.SellerID || ""),
        shopId: String(seller.IMShopID || ""),
        customerServiceId: String(seller.IMCustomerServiceID || ""),
        region: String(seller.ShopRegion || "").toUpperCase(),
        isAcross: Boolean(seller.IsAcross),
      });
    }
  }
  return entries;
}

function findSellerEntryById(entries, sellerId) {
  return entries.find((item) => item.sellerId === String(sellerId || "")) || null;
}

async function validateSellerAlignment(context, options, contextInfo, runtimeHooks) {
  const cookies = await context.cookies("https://seller.tiktokshopglobalselling.com");
  const activeSellerId = cookies.find((item) => item.name === "oec_seller_id_unified_seller_env")?.value || "";
  const unifiedSellerToken = cookies.find((item) => item.name === "UNIFIED_SELLER_TOKEN")?.value || "";
  const sellerEntries = parseUnifiedSellerToken(unifiedSellerToken);
  const capturedSellerEntry = findSellerEntryById(sellerEntries, contextInfo.oecSellerId);
  const activeSellerEntry = findSellerEntryById(sellerEntries, activeSellerId);

  contextInfo.activeSellerId = activeSellerId;
  contextInfo.activeSellerRegion = activeSellerEntry?.region || "";
  contextInfo.capturedSellerRegion = capturedSellerEntry?.region || "";
  contextInfo.shopId = capturedSellerEntry?.shopId || "";

  if (!capturedSellerEntry) {
    runtimeHooks.warn(`无法从 UNIFIED_SELLER_TOKEN 反查 oec_seller_id=${contextInfo.oecSellerId} 对应站点，将继续使用已捕获上下文。`);
    return;
  }

  if (capturedSellerEntry.region !== options.region) {
    throw new Error(
      [
        "当前 seller 上下文与所选站点不一致，已阻止抓取。",
        `所选站点: ${options.region}`,
        `实际 seller_id: ${contextInfo.oecSellerId}`,
        `实际站点: ${capturedSellerEntry.region}`,
        `活动 seller_id(cookie): ${activeSellerId || "unknown"}`,
        `活动站点(cookie): ${activeSellerEntry?.region || "unknown"}`,
        "请先在浏览器里切到正确站点后再重试。",
      ].join("\n")
    );
  }

  runtimeHooks.info(`站点已对齐: ${options.region} -> seller_id=${contextInfo.oecSellerId}`);
}

function getSameProductRegions(product) {
  return (product?.same_product_info_list || [])
    .map((item) => {
      const regionCode = String(item?.region?.code || "").trim().toUpperCase();
      const displayStatus = item?.product_status_view?.product_display_status;
      return regionCode ? `${regionCode}:${displayStatus ?? ""}` : "";
    })
    .filter(Boolean)
    .join(" | ");
}

function ensureRequestEnvelope(payload) {
  if (!payload || typeof payload !== "object") {
    return { request: {} };
  }
  if (!payload.request || typeof payload.request !== "object") {
    payload.request = {};
  }
  return payload;
}

function buildPayloadFromTemplate(template, fallbackFactory) {
  return ensureRequestEnvelope(deepClone(template) || fallbackFactory());
}

function buildCoreStatsPayload(contextInfo, options, dateString) {
  const payload = buildPayloadFromTemplate(
    contextInfo.endpointTemplates[ANALYSIS_ENDPOINTS.coreStats]?.body,
    () => ({
      request: {
        time_descriptor: buildTimeDescriptor(dateString, true),
        filter: { product_id: options.productId },
      },
    })
  );
  payload.request.time_descriptor = buildTimeDescriptor(dateString, true);
  payload.request.filter = {
    ...(payload.request.filter || {}),
    product_id: options.productId,
  };
  return payload;
}

function buildProductListPayload(contextInfo, options, dateString, page) {
  const payload = buildPayloadFromTemplate(
    contextInfo.endpointTemplates[ANALYSIS_ENDPOINTS.productList]?.body,
    () => ({
      request: {
        search: {},
        filter: {},
        time_descriptor: buildTimeDescriptor(dateString, false),
        list_control: {
          rules: [{ direction: 2, field: "gmv" }],
          pagination: { size: options.pageSize, page: 0 },
        },
      },
    })
  );
  payload.request.search = payload.request.search && typeof payload.request.search === "object" ? payload.request.search : {};
  payload.request.filter = payload.request.filter && typeof payload.request.filter === "object" ? payload.request.filter : {};
  payload.request.time_descriptor = buildTimeDescriptor(dateString, false);
  payload.request.list_control = payload.request.list_control || {};
  payload.request.list_control.pagination = {
    ...(payload.request.list_control.pagination || {}),
    page,
    size: options.pageSize,
  };
  if (!Array.isArray(payload.request.list_control.rules) || !payload.request.list_control.rules.length) {
    payload.request.list_control.rules = [{ direction: 2, field: "gmv" }];
  }
  return payload;
}

function buildReviewPayload(contextInfo, options, dateString) {
  const payload = buildPayloadFromTemplate(
    contextInfo.endpointTemplates[ANALYSIS_ENDPOINTS.review]?.body,
    () => ({
      request: {
        time_descriptor: buildTimeDescriptor(dateString, true),
        filter: { product_id: options.productId },
      },
    })
  );
  payload.request.time_descriptor = buildTimeDescriptor(dateString, true);
  payload.request.filter = {
    ...(payload.request.filter || {}),
    product_id: options.productId,
  };
  return payload;
}

function buildReversedStatsPayload(contextInfo, options, dateString) {
  const payload = buildPayloadFromTemplate(
    contextInfo.endpointTemplates[ANALYSIS_ENDPOINTS.reversedStats]?.body,
    () => ({
      request: {
        time_descriptor: buildTimeDescriptor(dateString, false),
        filter: { product_id: options.productId },
      },
    })
  );
  payload.request.time_descriptor = buildTimeDescriptor(dateString, false);
  payload.request.filter = {
    ...(payload.request.filter || {}),
    product_id: options.productId,
  };
  return payload;
}

function buildCreatorListPayload(contextInfo, options, dateString, page) {
  const payload = buildPayloadFromTemplate(
    contextInfo.endpointTemplates[ANALYSIS_ENDPOINTS.creatorList]?.body,
    () => ({
      request: {
        time_descriptor: buildTimeDescriptor(dateString, true),
        filter: { product_id: options.productId },
        list_control: {
          pagination: { page: 0, size: options.pageSize },
          rules: [{ field: "gmv", direction: 2 }],
        },
      },
    })
  );
  payload.request.time_descriptor = buildTimeDescriptor(dateString, true);
  payload.request.filter = {
    ...(payload.request.filter || {}),
    product_id: options.productId,
  };
  payload.request.list_control = payload.request.list_control || {};
  payload.request.list_control.pagination = {
    ...(payload.request.list_control.pagination || {}),
    page,
    size: options.pageSize,
  };
  if (!Array.isArray(payload.request.list_control.rules) || !payload.request.list_control.rules.length) {
    payload.request.list_control.rules = [{ field: "gmv", direction: 2 }];
  }
  return payload;
}

function buildContentListPayload(contextInfo, options, dateString, page, contentType) {
  const payload = buildPayloadFromTemplate(
    contextInfo.endpointTemplates[ANALYSIS_ENDPOINTS.contentList]?.body,
    () => ({
      request: {
        time_descriptor: buildTimeDescriptor(dateString, true),
        filter: { product_id: options.productId, content_type: contentType },
        list_control: {
          pagination: { page: 0, size: options.pageSize },
          rules: [{ field: "gmv", direction: 2 }],
        },
      },
    })
  );
  payload.request.time_descriptor = buildTimeDescriptor(dateString, true);
  payload.request.filter = {
    ...(payload.request.filter || {}),
    product_id: options.productId,
    content_type: contentType,
  };
  payload.request.list_control = payload.request.list_control || {};
  payload.request.list_control.pagination = {
    ...(payload.request.list_control.pagination || {}),
    page,
    size: options.pageSize,
  };
  if (!Array.isArray(payload.request.list_control.rules) || !payload.request.list_control.rules.length) {
    payload.request.list_control.rules = [{ field: "gmv", direction: 2 }];
  }
  return payload;
}

function buildSkuListPayload(contextInfo, options, dateString, page) {
  const payload = buildPayloadFromTemplate(
    contextInfo.endpointTemplates[ANALYSIS_ENDPOINTS.skuList]?.body,
    () => ({
      request: {
        time_descriptor: buildTimeDescriptor(dateString, false),
        filter: { product_id: options.productId },
        list_control: {
          rules: [{ direction: 2, field: "sku_gmv" }],
          pagination: { page: 0, size: options.pageSize },
        },
      },
    })
  );
  payload.request.time_descriptor = buildTimeDescriptor(dateString, false);
  payload.request.filter = {
    ...(payload.request.filter || {}),
    product_id: options.productId,
  };
  payload.request.list_control = payload.request.list_control || {};
  payload.request.list_control.pagination = {
    ...(payload.request.list_control.pagination || {}),
    page,
    size: options.pageSize,
  };
  if (!Array.isArray(payload.request.list_control.rules) || !payload.request.list_control.rules.length) {
    payload.request.list_control.rules = [{ direction: 2, field: "sku_gmv" }];
  }
  return payload;
}

function buildSkuStockStatusPayload(contextInfo, options) {
  const payload = buildPayloadFromTemplate(
    contextInfo.endpointTemplates[ANALYSIS_ENDPOINTS.skuCountByStockStatus]?.body,
    () => ({
      request: {
        filter: { product_id: options.productId },
      },
    })
  );
  payload.request.filter = {
    ...(payload.request.filter || {}),
    product_id: options.productId,
  };
  return payload;
}

function buildOptimisationPayload(contextInfo, options) {
  const payload = buildPayloadFromTemplate(
    contextInfo.endpointTemplates[ANALYSIS_ENDPOINTS.optimisation]?.body,
    () => ({
      request: {
        filter: { product_id: options.productId },
      },
    })
  );
  payload.request.filter = {
    ...(payload.request.filter || {}),
    product_id: options.productId,
  };
  return payload;
}

function buildInventoryPayload(contextInfo, options) {
  const fallbackWindow = rollingWindow(30, 1);
  const payload = buildPayloadFromTemplate(
    contextInfo.endpointTemplates[ANALYSIS_ENDPOINTS.inventory]?.body,
    () => ({
      request: {
        time_descriptor: fallbackWindow,
        filter: { product_id: options.productId },
      },
    })
  );
  if (!payload.request.time_descriptor) {
    payload.request.time_descriptor = fallbackWindow;
  }
  payload.request.filter = {
    ...(payload.request.filter || {}),
    product_id: options.productId,
  };
  return payload;
}

function buildPriceTrackingPayload(contextInfo, options) {
  const fallbackWindow = rollingWindow(90, 1);
  const payload = buildPayloadFromTemplate(
    contextInfo.endpointTemplates[ANALYSIS_ENDPOINTS.priceTracking]?.body,
    () => ({
      request: {
        time_descriptor: fallbackWindow,
        filter: { product_id: options.productId },
      },
    })
  );
  if (!payload.request.time_descriptor) {
    payload.request.time_descriptor = fallbackWindow;
  }
  payload.request.filter = {
    ...(payload.request.filter || {}),
    product_id: options.productId,
  };
  return payload;
}

async function openWithLoginRecovery(page, targetUrl, options, runtimeHooks) {
  const accountLabel = options.merchantAccountHint || options.presetName || "目标账号";
  const targetSummary = `站点 ${options.region} / 商品 ${options.productId}`;

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    runtimeHooks.info(`按当前店铺登录态直达商品分析页: ${targetSummary}`);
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
        "当前登录态失效，脚本已经直跳商品分析页，但页面要求重新登录：",
        `1. 登录账号 ${accountLabel}`,
        "2. 如果该账号下有多个店铺，确认顶部已切到这次要抓取的店铺",
        `3. 确认站点是 ${options.region}`,
        "4. 登录完成后回到抓取台点击“我已完成，继续”",
      ].join("\n"),
      { type: "login" }
    );
    runtimeHooks.setPhase("resolving_context", { targetUrl });
  }

  throw new Error("Login required, but the page still redirected to /account/login after retry.");
}

function assertOnExpectedProductAnalysisPage(currentUrl, options) {
  let parsed;
  try {
    parsed = new URL(currentUrl);
  } catch (error) {
    throw new Error(`目标商品分析页校验失败，当前 URL 无法解析：${currentUrl}`);
  }

  const expectedPath = "/compass/product-analysis/detail";
  const currentRegion = parsed.searchParams.get("shop_region") || "";
  const currentProductId = parsed.searchParams.get("id") || "";
  if (parsed.pathname !== expectedPath || currentRegion !== String(options.region) || currentProductId !== String(options.productId)) {
    throw new Error(
      [
        "当前页面没有停留在指定商品分析详情页，已阻止抓取。",
        `期望：${expectedPath}?id=${options.productId}&shop_region=${options.region}`,
        `实际：${currentUrl}`,
      ].join("\n")
    );
  }
}

function assertOnExpectedProductAnalysisListPage(currentUrl, options) {
  let parsed;
  try {
    parsed = new URL(currentUrl);
  } catch (error) {
    throw new Error(`目标商品分析列表页校验失败，当前 URL 无法解析：${currentUrl}`);
  }

  const expectedPath = "/compass/product-analysis";
  const currentRegion = parsed.searchParams.get("shop_region") || "";
  if (parsed.pathname !== expectedPath || currentRegion !== String(options.region)) {
    throw new Error(
      [
        "当前页面没有停留在指定商品分析列表页，已阻止抓取。",
        `期望：${expectedPath}?shop_region=${options.region}`,
        `实际：${currentUrl}`,
      ].join("\n")
    );
  }
}

function assertOnExpectedProductManagePage(currentUrl, options) {
  let parsed;
  try {
    parsed = new URL(currentUrl);
  } catch (error) {
    throw new Error(`鐩爣鍟嗗搧绠＄悊椤垫牎楠屽け璐ワ紝褰撳墠 URL 鏃犳硶瑙ｆ瀽锛?{currentUrl}`);
  }

  const expectedPath = "/product/manage";
  const currentRegion = parsed.searchParams.get("shop_region") || "";
  if (parsed.pathname !== expectedPath || currentRegion !== String(options.region)) {
    throw new Error(
      [
        "褰撳墠椤甸潰娌℃湁鍋滅暀鍦ㄦ寚瀹氱珯鐐圭殑鍟嗗搧绠＄悊椤碉紝宸查樆姝㈠晢鍝佸綊灞炴牎楠屻€?",
        `鏈熸湜锛?{expectedPath}?shop_region=${options.region}`,
        `瀹為檯锛?{currentUrl}`,
      ].join("\n")
    );
  }
}

async function resolveAnalysisContext(page, options, runtimeHooks) {
  const detailUrl = buildAnalysisDetailUrl(options.region, options.productId, options.targetDates[0]);
  const contextInfo = {
    templateUrl: "",
    oecSellerId: "",
    activeSellerId: "",
    activeSellerRegion: "",
    capturedSellerRegion: "",
    shopId: "",
    endpointTemplates: {},
    capturedAt: "",
  };

  const routeHandler = async (route) => {
    const request = route.request();
    const urlString = request.url();
    try {
      const parsed = new URL(urlString);
      const pathname = parsed.pathname;
      if (pathname.startsWith("/api/v2/insights/seller/ttp/product/")) {
        if (!contextInfo.templateUrl) {
          contextInfo.templateUrl = urlString;
          contextInfo.oecSellerId = parsed.searchParams.get("oec_seller_id") || "";
        }
        if (!contextInfo.endpointTemplates[pathname]) {
          let body = null;
          try {
            body = request.postDataJSON();
          } catch (error) {
            body = null;
          }
          contextInfo.endpointTemplates[pathname] = {
            url: urlString,
            body,
          };
        }
      }
    } catch (error) {
      // Ignore malformed vendor URLs.
    }
    await route.continue();
  };

  await page.route("**/api/v2/insights/seller/ttp/product/**", routeHandler);

  runtimeHooks.setPhase("resolving_context", { detailUrl });
  try {
    await openWithLoginRecovery(page, detailUrl, options, runtimeHooks);
    assertOnExpectedProductAnalysisPage(page.url(), options);

    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      if (contextInfo.endpointTemplates[ANALYSIS_ENDPOINTS.coreStats]) {
        break;
      }
      await sleep(250);
    }

    await page.waitForTimeout(3000);
  } finally {
    await page.unroute("**/api/v2/insights/seller/ttp/product/**", routeHandler);
  }

  if (!contextInfo.templateUrl || !contextInfo.endpointTemplates[ANALYSIS_ENDPOINTS.coreStats]) {
    throw new Error("Could not resolve product analysis API context. Open the correct product analysis page and retry.");
  }

  contextInfo.capturedAt = nowIso();
  return contextInfo;
}

async function resolveProductListContext(page, options, runtimeHooks) {
  const listUrl = buildAnalysisListUrl(options.region, options.targetDates[0]);
  const listContext = {
    templateUrl: "",
    oecSellerId: "",
    endpointTemplate: null,
  };

  const routeHandler = async (route) => {
    const request = route.request();
    const urlString = request.url();
    try {
      const parsed = new URL(urlString);
      if (parsed.pathname === ANALYSIS_ENDPOINTS.productList) {
        if (!listContext.templateUrl) {
          listContext.templateUrl = urlString;
          listContext.oecSellerId = parsed.searchParams.get("oec_seller_id") || "";
        }
        if (!listContext.endpointTemplate) {
          let body = null;
          try {
            body = request.postDataJSON();
          } catch (error) {
            body = null;
          }
          listContext.endpointTemplate = {
            url: urlString,
            body,
          };
        }
      }
    } catch (error) {
      // Ignore malformed vendor URLs.
    }
    await route.continue();
  };

  await page.route("**/api/v2/insights/seller/ttp/product/list**", routeHandler);
  runtimeHooks.setPhase("resolving_context", { listUrl });
  try {
    await openWithLoginRecovery(page, listUrl, options, runtimeHooks);
    assertOnExpectedProductAnalysisListPage(page.url(), options);

    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      if (listContext.endpointTemplate) {
        break;
      }
      await sleep(250);
    }

    await page.waitForTimeout(1500);
  } finally {
    await page.unroute("**/api/v2/insights/seller/ttp/product/list**", routeHandler);
  }

  if (!listContext.templateUrl || !listContext.endpointTemplate) {
    throw new Error("Could not resolve product analysis list API context. Open the correct product analysis list page and retry.");
  }

  return listContext;
}

async function resolveProductManageListContext(page, options, runtimeHooks) {
  const manageUrl = buildProductManageUrl(options.region);
  const listContext = {
    listRequestUrl: "",
    oecSellerId: "",
    sellerId: "",
  };

  const tryExtractFromUrl = (urlString) => {
    try {
      const parsed = new URL(urlString);
      if (parsed.pathname.endsWith(PRODUCT_MANAGE_LIST_PATH)) {
        if (!listContext.listRequestUrl) {
          listContext.listRequestUrl = urlString;
        }
        const oecSellerId = parsed.searchParams.get("oec_seller_id") || "";
        const sellerId = parsed.searchParams.get("seller_id") || "";
        if (!listContext.oecSellerId && oecSellerId) {
          listContext.oecSellerId = oecSellerId;
        }
        if (!listContext.sellerId && sellerId) {
          listContext.sellerId = sellerId;
        }
      }
    } catch (error) {
      // Ignore malformed vendor URLs.
    }
  };

  const onRequest = (request) => {
    tryExtractFromUrl(request.url());
  };

  page.on("request", onRequest);
  runtimeHooks.setPhase("validating_product", { manageUrl, productId: options.productId });
  try {
    await openWithLoginRecovery(page, manageUrl, options, runtimeHooks);
    assertOnExpectedProductManagePage(page.url(), options);

    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      if (listContext.listRequestUrl && listContext.oecSellerId && listContext.sellerId) {
        break;
      }
      await sleep(250);
    }
  } finally {
    page.off("request", onRequest);
  }

  if (!listContext.listRequestUrl || !listContext.oecSellerId || !listContext.sellerId) {
    throw new Error("Could not resolve product manage list request context. Open the correct product manage page and retry.");
  }

  return listContext;
}

async function apiPostJson(api, url, payload, options, pathLabel) {
  let lastError = null;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await api.post(url, {
        data: payload,
        headers: buildRequestHeaders(options.region),
      });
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
  throw lastError || new Error(`Failed to call API: ${pathLabel}`);
}

function buildEndpointUrl(contextInfo, endpointPath) {
  const templateUrl = contextInfo.endpointTemplates[endpointPath]?.url || contextInfo.templateUrl;
  if (!templateUrl) {
    throw new Error(`Missing endpoint template for ${endpointPath}`);
  }
  return buildUnsignedUrl(templateUrl, endpointPath).toString();
}

async function fetchSingleReport(api, contextInfo, endpointPath, payload, options) {
  return apiPostJson(api, buildEndpointUrl(contextInfo, endpointPath), payload, options, endpointPath);
}

async function fetchProductListItemById(api, contextInfo, options, dateString) {
  let page = 0;
  let safety = 0;

  while (safety < 100) {
    safety += 1;
    const payload = buildProductListPayload(contextInfo, options, dateString, page);
    const json = await fetchSingleReport(api, contextInfo, ANALYSIS_ENDPOINTS.productList, payload, options);
    const items = Array.isArray(json?.data?.items) ? json.data.items : [];
    const matchedItem = items.find((item) => {
      const metaProductId = String(item?.meta?.product_id || "");
      const statsProductId = String(item?.stats?.product_id || "");
      return metaProductId === options.productId || statsProductId === options.productId;
    }) || null;
    const nextPagination = json?.data?.list_control?.next_pagination || {};

    if (matchedItem) {
      return {
        item: matchedItem,
        lastPage: page,
        nextPagination,
        lastResponse: json,
      };
    }

    if (!nextPagination.has_more) {
      break;
    }

    const nextPage = Number(nextPagination.next_page);
    if (!Number.isFinite(nextPage) || nextPage === page) {
      break;
    }
    page = nextPage;
  }

  throw new Error(`Could not find productId=${options.productId} in product analysis list for ${dateString}.`);
}

function buildProductManageListRequestUrl(templateUrl, pageNumber, pageSize = DEFAULT_PAGE_SIZE) {
  const parsed = buildUnsignedUrl(templateUrl, PRODUCT_MANAGE_LIST_PATH);
  parsed.searchParams.set("page_number", String(pageNumber));
  parsed.searchParams.set("page_size", String(pageSize));
  parsed.searchParams.set("tab_id", PRODUCT_MANAGE_ALL_TAB_ID);
  parsed.searchParams.set("sku_number", PRODUCT_MANAGE_SKU_NUMBER);
  parsed.searchParams.set("same_product_page_size", "3");
  parsed.searchParams.set("is_need_target_stock", "true");
  parsed.searchParams.set("product_sort_fields", "3");
  parsed.searchParams.set("product_sort_types", "0");
  return parsed.toString();
}

async function fetchProductManageListPage(api, templateUrl, pageNumber) {
  let lastError = null;
  const requestUrl = buildProductManageListRequestUrl(templateUrl, pageNumber);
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
  throw lastError || new Error(`Failed to fetch product manage list page ${pageNumber}`);
}

async function validateProductOwnership(context, options, contextInfo, runtimeHooks) {
  runtimeHooks.info(`[VERIFY] 校验商品归属: ${options.region} / ${options.productId}`);
  const validationPage = await context.newPage();
  try {
    const listContext = await resolveProductManageListContext(validationPage, options, runtimeHooks);
    const firstPage = await fetchProductManageListPage(context.request, listContext.listRequestUrl, 1);
    const pageSize = Number(firstPage?.data?.page_size || DEFAULT_PAGE_SIZE);
    const totalProductCount = Number(firstPage?.data?.total_product_count || 0);
    const totalPages = Math.max(1, Math.ceil(totalProductCount / Math.max(pageSize, 1)));
    let matchedProduct = (firstPage?.data?.products || []).find((item) => String(item?.product_id || "") === options.productId) || null;

    for (let pageNumber = 2; !matchedProduct && pageNumber <= totalPages; pageNumber += 1) {
      const pageJson = await fetchProductManageListPage(context.request, listContext.listRequestUrl, pageNumber);
      const products = Array.isArray(pageJson?.data?.products) ? pageJson.data.products : [];
      matchedProduct = products.find((item) => String(item?.product_id || "") === options.productId) || null;
    }

    if (!matchedProduct) {
      throw new Error(
        [
          `当前站点 ${options.region} 的商品管理列表中未找到 productId=${options.productId}。`,
          "这通常说明你填入了其他站点或其他店铺的商品 ID。",
          "商品分析页虽然可能还能打开，但脚本已阻止继续导出，以免抓到错商品。",
        ].join("\n")
      );
    }

    contextInfo.validatedProductName = String(matchedProduct?.product_name || "");
    contextInfo.validatedProductStatus = String(
      matchedProduct?.product_status_view?.product_display_status
      || matchedProduct?.product_status
      || ""
    );
    contextInfo.validatedProductSameRegions = getSameProductRegions(matchedProduct);

    runtimeHooks.info(
      `[VERIFY] 商品归属已确认: ${options.productId}${contextInfo.validatedProductName ? ` / ${contextInfo.validatedProductName}` : ""}`
    );
  } finally {
    await validationPage.close().catch(() => {});
  }
}

async function fetchPagedItems(api, contextInfo, endpointPath, payloadFactory, options) {
  const rows = [];
  let page = 0;
  let safety = 0;

  while (safety < 100) {
    safety += 1;
    const payload = payloadFactory(page);
    const json = await fetchSingleReport(api, contextInfo, endpointPath, payload, options);
    const items = Array.isArray(json?.data?.items) ? json.data.items : [];
    rows.push(...items);
    const nextPagination = json?.data?.list_control?.next_pagination || {};
    if (!nextPagination.has_more) {
      return {
        items: rows,
        lastPage: page,
        nextPagination,
        lastResponse: json,
      };
    }
    const nextPage = Number(nextPagination.next_page);
    if (!Number.isFinite(nextPage) || nextPage === page) {
      break;
    }
    page = nextPage;
  }

  throw new Error(`Pagination did not converge for ${endpointPath}`);
}

function safeValue(value) {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value;
  }
  if (Array.isArray(value)) {
    if (value.every((item) => item === null || item === undefined || ["string", "number", "boolean"].includes(typeof item))) {
      return value.join(" | ");
    }
    return JSON.stringify(value);
  }
  return JSON.stringify(value);
}

function flattenInto(target, prefix, value) {
  if (value === null || value === undefined) {
    return;
  }
  if (Array.isArray(value) || typeof value !== "object") {
    target[prefix] = safeValue(value);
    return;
  }
  for (const [key, item] of Object.entries(value)) {
    const nextPrefix = prefix ? `${prefix}_${key}` : key;
    if (item && typeof item === "object" && !Array.isArray(item)) {
      flattenInto(target, nextPrefix, item);
      continue;
    }
    target[nextPrefix] = safeValue(item);
  }
}

function buildDailySummaryRow(dateString, options, coreStatsJson, reviewJson, reversedStatsJson) {
  const row = {
    target_date: dateString,
    region: options.region,
    product_id: options.productId,
  };
  flattenInto(row, "product_meta", coreStatsJson?.data?.product_meta || {});
  flattenInto(row, "current_overall", coreStatsJson?.data?.current_data?.overall_data || {});
  flattenInto(row, "previous_overall", coreStatsJson?.data?.previous_data?.overall_data || {});
  flattenInto(row, "review_overall", reviewJson?.data?.overall_stats || {});
  flattenInto(row, "review_historical", reviewJson?.data?.historical_stats || {});
  flattenInto(row, "reversed_overall", reversedStatsJson?.data?.reversed_overall_data || {});
  flattenInto(row, "reversed_trend", reversedStatsJson?.data?.reversed_trend_data || []);
  row.reversed_unit_sold_cnt = safeValue(reversedStatsJson?.data?.unit_sold_cnt);
  return row;
}

function buildRankRows(items, baseFields) {
  return items.map((item, index) => {
    const row = {
      ...baseFields,
      rank: index + 1,
    };
    flattenInto(row, "", item);
    return row;
  });
}

function buildStockStatusRows(items, baseFields) {
  return items.map((item) => {
    const row = { ...baseFields };
    flattenInto(row, "", item);
    return row;
  });
}

function buildInventoryRows(payload, inventoryJson, baseFields) {
  const row = {
    ...baseFields,
    window_start: payload?.request?.time_descriptor?.start || "",
    window_end: payload?.request?.time_descriptor?.end || "",
  };
  flattenInto(row, "", inventoryJson?.data || {});
  return [row];
}

function buildPriceTrackingRows(payload, priceTrackingJson, baseFields) {
  const items = Array.isArray(priceTrackingJson?.data?.price_change_events) ? priceTrackingJson.data.price_change_events : [];
  return items.map((item, index) => {
    const row = {
      ...baseFields,
      window_start: payload?.request?.time_descriptor?.start || "",
      window_end: payload?.request?.time_descriptor?.end || "",
      rank: index + 1,
    };
    flattenInto(row, "", item);
    return row;
  });
}

function buildOptimisationRows(items, baseFields) {
  return items.map((item, index) => {
    const row = {
      ...baseFields,
      rank: index + 1,
    };
    flattenInto(row, "", item);
    return row;
  });
}

function pickFields(source, keys) {
  const result = {};
  for (const key of keys) {
    if (source && source[key] !== undefined) {
      result[key] = source[key];
    }
  }
  return result;
}

function firstDailyReport(rawDaily) {
  const [firstDate] = Object.keys(rawDaily || {});
  return firstDate ? rawDaily[firstDate] : null;
}

function buildCategoryBaseRow(dateString, options, reports = null) {
  const productMeta = reports?.coreStats?.data?.product_meta || {};
  return {
    target_date: dateString,
    region: options.region,
    product_id: options.productId,
    product_name: String(productMeta.product_name || ""),
    product_status: safeValue(productMeta.product_status),
  };
}

function buildSalesRows(rawDaily, options) {
  return Object.entries(rawDaily || {}).map(([dateString, reports]) => {
    const row = buildCategoryBaseRow(dateString, options, reports);
    flattenInto(row, "current_sales", pickFields(reports?.coreStats?.data?.current_data?.overall_data?.stats || {}, SALES_STAT_FIELDS));
    flattenInto(row, "previous_sales", pickFields(reports?.coreStats?.data?.previous_data?.overall_data?.stats || {}, SALES_STAT_FIELDS));
    return row;
  });
}

function buildMallTrafficRows(rawDaily, options) {
  return Object.entries(rawDaily || {}).map(([dateString, reports]) => {
    const row = buildCategoryBaseRow(dateString, options, reports);
    flattenInto(row, "current_traffic", pickFields(reports?.coreStats?.data?.current_data?.overall_data?.stats || {}, MALL_TRAFFIC_FIELDS));
    flattenInto(row, "previous_traffic", pickFields(reports?.coreStats?.data?.previous_data?.overall_data?.stats || {}, MALL_TRAFFIC_FIELDS));
    return row;
  });
}

function buildProductListMetricsRows(rawDaily, options, contextInfo) {
  return Object.entries(rawDaily || {}).map(([dateString, reports]) => {
    const item = reports?.productList?.item || {};
    const meta = item?.meta || {};
    const stats = item?.stats || {};
    const row = {
      target_date: dateString,
      region: options.region,
      product_id: String(meta.product_id || stats.product_id || options.productId),
      product_name: String(meta.product_name || contextInfo.validatedProductName || ""),
      product_status: safeValue(meta.product_status),
      product_status_label: String(contextInfo.validatedProductStatus || ""),
      inventory_cnt: safeValue(meta.inventory_cnt),
    };
    flattenInto(row, "", pickFields(stats, PRODUCT_LIST_METRIC_FIELDS));
    return row;
  });
}

function buildReviewRows(rawDaily, options) {
  return Object.entries(rawDaily || {}).map(([dateString, reports]) => {
    const row = buildCategoryBaseRow(dateString, options, reports);
    flattenInto(row, "overall_review", reports?.review?.data?.overall_stats || {});
    flattenInto(row, "selected_period_review", reports?.review?.data?.historical_stats || {});
    return row;
  });
}

function buildCancelRefundRows(rawDaily, options) {
  return Object.entries(rawDaily || {}).map(([dateString, reports]) => {
    const row = buildCategoryBaseRow(dateString, options, reports);
    flattenInto(row, "reversed", reports?.reversedStats?.data?.reversed_overall_data?.stats || {});
    row.reversed_unit_sold_cnt = safeValue(reports?.reversedStats?.data?.unit_sold_cnt);
    return row;
  });
}

function buildInventoryCategoryRows(rawDaily, rollingReports, options) {
  const reports = firstDailyReport(rawDaily);
  const row = {
    ...buildCategoryBaseRow("", options, reports),
    window_start: rollingReports.inventoryPayload?.request?.time_descriptor?.start || "",
    window_end: rollingReports.inventoryPayload?.request?.time_descriptor?.end || "",
  };
  flattenInto(row, "inventory", rollingReports.inventoryJson?.data || {});
  for (const item of rollingReports.skuStockJson?.data?.stock_status_count || []) {
    row[`stock_status_${item.status}_count`] = safeValue(item.count);
  }
  return [row];
}

function buildPricingRows(rawDaily, rollingReports, options) {
  const reports = firstDailyReport(rawDaily);
  const productMeta = reports?.coreStats?.data?.product_meta || {};
  return rollingReports.priceTrackingRows.map((row) => {
    const nextRow = {
      ...row,
      product_name: String(productMeta.product_name || row.product_name || ""),
      product_status: safeValue(productMeta.product_status),
    };
    flattenInto(nextRow, "current_price", pickFields(productMeta, ["min_sale_price", "max_sale_price"]));
    return nextRow;
  });
}

function buildDateLabel(startDate, endDate) {
  if (!startDate && !endDate) {
    return "unknown-date";
  }
  if (!endDate || startDate === endDate) {
    return startDate || endDate;
  }
  return `${startDate}_to_${endDate}`;
}

function buildCategoryOutputFile(outputBase, productId, dataTypeLabel, dataDate, extension) {
  const safeType = sanitizePathSegment(dataTypeLabel, "unknown-type");
  const safeDate = sanitizePathSegment(dataDate, "unknown-date");
  const safeProductId = sanitizePathSegment(productId, "unknown-product");
  return path.join(outputBase, safeType, safeDate, `${safeDate}_${safeProductId}_${safeType}.${extension}`);
}

function writeCategoryOutputSet({
  outputBase,
  productId,
  dataTypeLabel,
  rows,
  metadataBase,
  preferredColumns = [],
  defaultDate,
  dateField = "target_date",
}) {
  const groupedRows = new Map();

  for (const row of rows || []) {
    const rowDate = dateField ? String(row?.[dateField] || "").trim() : "";
    const fileDate = rowDate || defaultDate || "unknown-date";
    if (!groupedRows.has(fileDate)) {
      groupedRows.set(fileDate, []);
    }
    groupedRows.get(fileDate).push(row);
  }

  if (!groupedRows.size) {
    groupedRows.set(defaultDate || "unknown-date", []);
  }

  const jsonPaths = [];
  const csvPaths = [];
  for (const [fileDate, fileRows] of groupedRows.entries()) {
    const jsonPath = buildCategoryOutputFile(outputBase, productId, dataTypeLabel, fileDate, "json");
    const csvPath = buildCategoryOutputFile(outputBase, productId, dataTypeLabel, fileDate, "csv");
    writeJson(jsonPath, {
      ...metadataBase,
      category: dataTypeLabel,
      dataDate: fileDate,
      rows: fileRows,
    });
    writeCsv(csvPath, fileRows, preferredColumns);
    jsonPaths.push(jsonPath);
    csvPaths.push(csvPath);
  }

  return {
    jsonPaths,
    csvPaths,
    jsonPath: jsonPaths[jsonPaths.length - 1] || "",
    csvPath: csvPaths[csvPaths.length - 1] || "",
  };
}

function collectColumns(rows, preferred = []) {
  const columns = [];
  const seen = new Set();
  for (const key of preferred) {
    if (!seen.has(key)) {
      columns.push(key);
      seen.add(key);
    }
  }
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!seen.has(key)) {
        columns.push(key);
        seen.add(key);
      }
    }
  }
  return columns;
}

function writeJson(filePath, payload) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
}

function writeCsv(filePath, rows, preferredColumns = []) {
  ensureDir(path.dirname(filePath));
  const columns = collectColumns(rows, preferredColumns);
  const lines = [
    columns.join(","),
    ...rows.map((row) => columns.map((column) => escapeCsv(row[column])).join(",")),
  ];
  fs.writeFileSync(filePath, `${lines.join("\n")}\n`, "utf8");
}

async function collectDailyReports(api, contextInfo, options, runtimeHooks) {
  const dailySummaryRows = [];
  const creatorRows = [];
  const contentRows = [];
  const skuRows = [];
  const rawDaily = {};

  for (let index = 0; index < options.targetDates.length; index += 1) {
    const dateString = options.targetDates[index];
    runtimeHooks.setProgress({
      currentIndex: index + 1,
      total: options.targetDates.length,
      currentLabel: `${index + 1}/${options.targetDates.length} ${dateString}`,
    });
    runtimeHooks.info(`[DAY] ${index + 1}/${options.targetDates.length} -> ${dateString}`);

    const [
      productListSnapshot,
      coreStatsJson,
      reviewJson,
      reversedStatsJson,
      creatorList,
      videoContentList,
      liveContentList,
      skuList,
    ] = await Promise.all([
      fetchProductListItemById(api, contextInfo, options, dateString),
      fetchSingleReport(api, contextInfo, ANALYSIS_ENDPOINTS.coreStats, buildCoreStatsPayload(contextInfo, options, dateString), options),
      fetchSingleReport(api, contextInfo, ANALYSIS_ENDPOINTS.review, buildReviewPayload(contextInfo, options, dateString), options),
      fetchSingleReport(api, contextInfo, ANALYSIS_ENDPOINTS.reversedStats, buildReversedStatsPayload(contextInfo, options, dateString), options),
      fetchPagedItems(api, contextInfo, ANALYSIS_ENDPOINTS.creatorList, (page) => buildCreatorListPayload(contextInfo, options, dateString, page), options),
      fetchPagedItems(api, contextInfo, ANALYSIS_ENDPOINTS.contentList, (page) => buildContentListPayload(contextInfo, options, dateString, page, 3), options),
      fetchPagedItems(api, contextInfo, ANALYSIS_ENDPOINTS.contentList, (page) => buildContentListPayload(contextInfo, options, dateString, page, 2), options),
      fetchPagedItems(api, contextInfo, ANALYSIS_ENDPOINTS.skuList, (page) => buildSkuListPayload(contextInfo, options, dateString, page), options),
    ]);

    dailySummaryRows.push(buildDailySummaryRow(dateString, options, coreStatsJson, reviewJson, reversedStatsJson));
    creatorRows.push(
      ...buildRankRows(creatorList.items, {
        target_date: dateString,
        region: options.region,
        product_id: options.productId,
        item_type: "creator",
      })
    );
    contentRows.push(
      ...buildRankRows(videoContentList.items, {
        target_date: dateString,
        region: options.region,
        product_id: options.productId,
        item_type: "content",
        content_type: 3,
        content_label: "video",
      }),
      ...buildRankRows(liveContentList.items, {
        target_date: dateString,
        region: options.region,
        product_id: options.productId,
        item_type: "content",
        content_type: 2,
        content_label: "live",
      })
    );
    skuRows.push(
      ...buildRankRows(skuList.items, {
        target_date: dateString,
        region: options.region,
        product_id: options.productId,
        item_type: "sku",
      })
    );

    rawDaily[dateString] = {
      productList: productListSnapshot,
      coreStats: coreStatsJson,
      review: reviewJson,
      reversedStats: reversedStatsJson,
      creators: creatorList,
      contentVideo: videoContentList,
      contentLive: liveContentList,
      skus: skuList,
    };
  }

  return {
    dailySummaryRows,
    creatorRows,
    contentRows,
    skuRows,
    rawDaily,
  };
}

async function collectRunLevelReports(api, contextInfo, options, runtimeHooks) {
  runtimeHooks.info("[ROLLING] 拉取库存、价格追踪、SKU 状态和优化建议");

  const inventoryPayload = buildInventoryPayload(contextInfo, options);
  const priceTrackingPayload = buildPriceTrackingPayload(contextInfo, options);
  const skuStockPayload = buildSkuStockStatusPayload(contextInfo, options);
  const optimisationPayload = buildOptimisationPayload(contextInfo, options);

  const [inventoryJson, priceTrackingJson, skuStockJson, optimisationJson] = await Promise.all([
    fetchSingleReport(api, contextInfo, ANALYSIS_ENDPOINTS.inventory, inventoryPayload, options),
    fetchSingleReport(api, contextInfo, ANALYSIS_ENDPOINTS.priceTracking, priceTrackingPayload, options),
    fetchSingleReport(api, contextInfo, ANALYSIS_ENDPOINTS.skuCountByStockStatus, skuStockPayload, options),
    fetchSingleReport(api, contextInfo, ANALYSIS_ENDPOINTS.optimisation, optimisationPayload, options),
  ]);

  return {
    inventoryPayload,
    inventoryJson,
    inventoryRows: buildInventoryRows(inventoryPayload, inventoryJson, {
      region: options.region,
      product_id: options.productId,
    }),
    priceTrackingPayload,
    priceTrackingJson,
    priceTrackingRows: buildPriceTrackingRows(priceTrackingPayload, priceTrackingJson, {
      region: options.region,
      product_id: options.productId,
    }),
    skuStockPayload,
    skuStockJson,
    skuStockStatusRows: buildStockStatusRows(
      Array.isArray(skuStockJson?.data?.stock_status_count) ? skuStockJson.data.stock_status_count : [],
      { region: options.region, product_id: options.productId }
    ),
    optimisationPayload,
    optimisationJson,
    optimisationRows: buildOptimisationRows(
      Array.isArray(optimisationJson?.data?.optimisation_items) ? optimisationJson.data.optimisation_items : [],
      { region: options.region, product_id: options.productId }
    ),
  };
}

async function exportAnalysisReports(context, options, contextInfo, runtimeHooks) {
  ensureDir(options.outputBase);
  const api = context.request;

  runtimeHooks.setPhase("exporting", {
    currentIndex: 0,
    total: options.targetDates.length,
    currentLabel: `0/${options.targetDates.length}`,
  });

  const dailyReports = await collectDailyReports(api, contextInfo, options, runtimeHooks);
  const rollingReports = await collectRunLevelReports(api, contextInfo, options, runtimeHooks);

  const productListMetricsRows = buildProductListMetricsRows(dailyReports.rawDaily, options, contextInfo);
  const salesRows = buildSalesRows(dailyReports.rawDaily, options);
  const mallTrafficRows = buildMallTrafficRows(dailyReports.rawDaily, options);
  const skuOverviewRows = dailyReports.skuRows;
  const contentAnalysisRows = dailyReports.contentRows;
  const creatorRows = dailyReports.creatorRows;
  const reviewRows = buildReviewRows(dailyReports.rawDaily, options);
  const cancelRefundRows = buildCancelRefundRows(dailyReports.rawDaily, options);
  const inventoryRows = buildInventoryCategoryRows(dailyReports.rawDaily, rollingReports, options);
  const pricingRows = buildPricingRows(dailyReports.rawDaily, rollingReports, options);

  const metadataBase = {
    source: "TikTok Shop Seller Center product analysis APIs",
    exportedAt: nowIso(),
    presetName: options.presetName,
    merchantAccountHint: options.merchantAccountHint,
    shopLabel: options.shopLabel,
    region: options.region,
    productId: options.productId,
    startDate: options.startDate,
    endDate: options.endDate,
    targetDates: options.targetDates,
    rangeLabel: options.rangeLabel,
    pageSize: options.pageSize,
    profileKey: options.profileKey,
    snapshotDate: options.snapshotDate,
    snapshotStamp: options.snapshotStamp,
    outputBase: options.outputBase,
    oecSellerId: contextInfo.oecSellerId,
    shopId: contextInfo.shopId,
    activeSellerId: contextInfo.activeSellerId,
    activeSellerRegion: contextInfo.activeSellerRegion,
    capturedSellerRegion: contextInfo.capturedSellerRegion,
    validatedProductName: contextInfo.validatedProductName || "",
    validatedProductStatus: contextInfo.validatedProductStatus || "",
    validatedProductSameRegions: contextInfo.validatedProductSameRegions || "",
    detailUrl: buildAnalysisDetailUrl(options.region, options.productId, options.startDate),
    resolvedAt: contextInfo.capturedAt,
  };

  const selectedDataDate = options.endDate;
  const manifestPath = buildCategoryOutputFile(options.outputBase, options.productId, "manifest", selectedDataDate, "json");
  const rawJsonPath = buildCategoryOutputFile(options.outputBase, options.productId, "raw", selectedDataDate, "json");

  const salesFiles = writeCategoryOutputSet({
    outputBase: options.outputBase,
    productId: options.productId,
    dataTypeLabel: "sales",
    rows: salesRows,
    metadataBase,
    preferredColumns: SALES_PREFERRED_COLUMNS,
    defaultDate: selectedDataDate,
  });
  const productListMetricsFiles = writeCategoryOutputSet({
    outputBase: options.outputBase,
    productId: options.productId,
    dataTypeLabel: "product_list_metrics",
    rows: productListMetricsRows,
    metadataBase,
    preferredColumns: PRODUCT_LIST_PREFERRED_COLUMNS,
    defaultDate: selectedDataDate,
  });
  const mallTrafficFiles = writeCategoryOutputSet({
    outputBase: options.outputBase,
    productId: options.productId,
    dataTypeLabel: "mall_traffic",
    rows: mallTrafficRows,
    metadataBase,
    preferredColumns: MALL_TRAFFIC_PREFERRED_COLUMNS,
    defaultDate: selectedDataDate,
  });
  const skuOverviewFiles = writeCategoryOutputSet({
    outputBase: options.outputBase,
    productId: options.productId,
    dataTypeLabel: "sku_overview",
    rows: skuOverviewRows,
    metadataBase,
    preferredColumns: ["target_date", "region", "product_id", "rank"],
    defaultDate: selectedDataDate,
  });
  const contentAnalysisFiles = writeCategoryOutputSet({
    outputBase: options.outputBase,
    productId: options.productId,
    dataTypeLabel: "content_analysis",
    rows: contentAnalysisRows,
    metadataBase,
    preferredColumns: ["target_date", "region", "product_id", "content_label", "content_type", "rank"],
    defaultDate: selectedDataDate,
  });
  const creatorFiles = writeCategoryOutputSet({
    outputBase: options.outputBase,
    productId: options.productId,
    dataTypeLabel: "creators",
    rows: creatorRows,
    metadataBase,
    preferredColumns: ["target_date", "region", "product_id", "rank"],
    defaultDate: selectedDataDate,
  });
  const reviewFiles = writeCategoryOutputSet({
    outputBase: options.outputBase,
    productId: options.productId,
    dataTypeLabel: "reviews",
    rows: reviewRows,
    metadataBase,
    preferredColumns: ["target_date", "region", "product_id", "product_name"],
    defaultDate: selectedDataDate,
  });
  const cancelRefundFiles = writeCategoryOutputSet({
    outputBase: options.outputBase,
    productId: options.productId,
    dataTypeLabel: "cancellation_refund_units",
    rows: cancelRefundRows,
    metadataBase,
    preferredColumns: ["target_date", "region", "product_id", "product_name"],
    defaultDate: selectedDataDate,
  });
  const inventoryFiles = writeCategoryOutputSet({
    outputBase: options.outputBase,
    productId: options.productId,
    dataTypeLabel: "inventory",
    rows: inventoryRows,
    metadataBase,
    preferredColumns: ["region", "product_id", "product_name", "window_start", "window_end"],
    defaultDate: selectedDataDate,
    dateField: null,
  });
  const pricingFiles = writeCategoryOutputSet({
    outputBase: options.outputBase,
    productId: options.productId,
    dataTypeLabel: "pricing",
    rows: pricingRows,
    metadataBase,
    preferredColumns: ["region", "product_id", "product_name", "window_start", "window_end", "rank"],
    defaultDate: selectedDataDate,
    dateField: null,
  });

  const manifest = {
    ...metadataBase,
    totalDates: options.targetDates.length,
    categoryCounts: {
      productListMetrics: productListMetricsRows.length,
      sales: salesRows.length,
      mallTraffic: mallTrafficRows.length,
      skuOverview: skuOverviewRows.length,
      contentAnalysis: contentAnalysisRows.length,
      creators: creatorRows.length,
      reviews: reviewRows.length,
      cancelRefund: cancelRefundRows.length,
      inventory: inventoryRows.length,
      pricing: pricingRows.length,
    },
    rollingWindows: {
      inventory: rollingReports.inventoryPayload?.request?.time_descriptor || null,
      priceTracking: rollingReports.priceTrackingPayload?.request?.time_descriptor || null,
    },
    endpointTemplates: Object.fromEntries(
      Object.entries(contextInfo.endpointTemplates).map(([key, value]) => [key, {
        url: buildUnsignedUrl(value.url).toString(),
        body: value.body,
      }])
    ),
    files: {
      manifestPath,
      productListMetricsJsonPaths: productListMetricsFiles.jsonPaths,
      productListMetricsCsvPaths: productListMetricsFiles.csvPaths,
      salesJsonPaths: salesFiles.jsonPaths,
      salesCsvPaths: salesFiles.csvPaths,
      mallTrafficJsonPaths: mallTrafficFiles.jsonPaths,
      mallTrafficCsvPaths: mallTrafficFiles.csvPaths,
      skuOverviewJsonPaths: skuOverviewFiles.jsonPaths,
      skuOverviewCsvPaths: skuOverviewFiles.csvPaths,
      contentAnalysisJsonPaths: contentAnalysisFiles.jsonPaths,
      contentAnalysisCsvPaths: contentAnalysisFiles.csvPaths,
      creatorJsonPaths: creatorFiles.jsonPaths,
      creatorCsvPaths: creatorFiles.csvPaths,
      reviewJsonPaths: reviewFiles.jsonPaths,
      reviewCsvPaths: reviewFiles.csvPaths,
      cancelRefundJsonPaths: cancelRefundFiles.jsonPaths,
      cancelRefundCsvPaths: cancelRefundFiles.csvPaths,
      inventoryJsonPaths: inventoryFiles.jsonPaths,
      inventoryCsvPaths: inventoryFiles.csvPaths,
      pricingJsonPaths: pricingFiles.jsonPaths,
      pricingCsvPaths: pricingFiles.csvPaths,
      rawJsonPath: options.includeRaw ? rawJsonPath : "",
    },
  };

  const rawPayload = {
    ...metadataBase,
    daily: dailyReports.rawDaily,
    rolling: {
      inventory: rollingReports.inventoryJson,
      priceTracking: rollingReports.priceTrackingJson,
      skuStockStatus: rollingReports.skuStockJson,
      optimisation: rollingReports.optimisationJson,
    },
  };

  writeJson(manifestPath, manifest);
  if (options.includeRaw) {
    writeJson(rawJsonPath, rawPayload);
  }

  runtimeHooks.info(`[OK] Exported list=${productListMetricsRows.length} / sales=${salesRows.length} / traffic=${mallTrafficRows.length} / sku=${skuOverviewRows.length} / creators=${creatorRows.length}`);

  return {
    outputBase: options.outputBase,
    manifestPath,
    productListMetricsJsonPath: productListMetricsFiles.jsonPath,
    productListMetricsCsvPath: productListMetricsFiles.csvPath,
    productListMetricsJsonPaths: productListMetricsFiles.jsonPaths,
    productListMetricsCsvPaths: productListMetricsFiles.csvPaths,
    salesJsonPath: salesFiles.jsonPath,
    salesCsvPath: salesFiles.csvPath,
    salesJsonPaths: salesFiles.jsonPaths,
    salesCsvPaths: salesFiles.csvPaths,
    mallTrafficJsonPath: mallTrafficFiles.jsonPath,
    mallTrafficCsvPath: mallTrafficFiles.csvPath,
    mallTrafficJsonPaths: mallTrafficFiles.jsonPaths,
    mallTrafficCsvPaths: mallTrafficFiles.csvPaths,
    skuOverviewJsonPath: skuOverviewFiles.jsonPath,
    skuOverviewCsvPath: skuOverviewFiles.csvPath,
    skuOverviewJsonPaths: skuOverviewFiles.jsonPaths,
    skuOverviewCsvPaths: skuOverviewFiles.csvPaths,
    contentAnalysisJsonPath: contentAnalysisFiles.jsonPath,
    contentAnalysisCsvPath: contentAnalysisFiles.csvPath,
    contentAnalysisJsonPaths: contentAnalysisFiles.jsonPaths,
    contentAnalysisCsvPaths: contentAnalysisFiles.csvPaths,
    creatorJsonPath: creatorFiles.jsonPath,
    creatorCsvPath: creatorFiles.csvPath,
    creatorJsonPaths: creatorFiles.jsonPaths,
    creatorCsvPaths: creatorFiles.csvPaths,
    reviewJsonPath: reviewFiles.jsonPath,
    reviewCsvPath: reviewFiles.csvPath,
    reviewJsonPaths: reviewFiles.jsonPaths,
    reviewCsvPaths: reviewFiles.csvPaths,
    cancelRefundJsonPath: cancelRefundFiles.jsonPath,
    cancelRefundCsvPath: cancelRefundFiles.csvPath,
    cancelRefundJsonPaths: cancelRefundFiles.jsonPaths,
    cancelRefundCsvPaths: cancelRefundFiles.csvPaths,
    inventoryJsonPath: inventoryFiles.jsonPath,
    inventoryCsvPath: inventoryFiles.csvPath,
    inventoryJsonPaths: inventoryFiles.jsonPaths,
    inventoryCsvPaths: inventoryFiles.csvPaths,
    pricingJsonPath: pricingFiles.jsonPath,
    pricingCsvPath: pricingFiles.csvPath,
    pricingJsonPaths: pricingFiles.jsonPaths,
    pricingCsvPaths: pricingFiles.csvPaths,
    rawJsonPath: options.includeRaw ? rawJsonPath : "",
    dailySummaryJsonPath: salesFiles.jsonPath,
    dailySummaryCsvPath: salesFiles.csvPath,
    contentJsonPath: contentAnalysisFiles.jsonPath,
    contentCsvPath: contentAnalysisFiles.csvPath,
    skuJsonPath: skuOverviewFiles.jsonPath,
    skuCsvPath: skuOverviewFiles.csvPath,
    totalDates: options.targetDates.length,
    productListMetricsCount: productListMetricsRows.length,
    salesCount: salesRows.length,
    mallTrafficCount: mallTrafficRows.length,
    creatorCount: creatorRows.length,
    contentCount: contentAnalysisRows.length,
    skuCount: skuOverviewRows.length,
    reviewCount: reviewRows.length,
    cancelRefundCount: cancelRefundRows.length,
    inventoryCount: inventoryRows.length,
    pricingCount: pricingRows.length,
    rollingWindows: {
      inventory: rollingReports.inventoryPayload?.request?.time_descriptor || null,
      priceTracking: rollingReports.priceTrackingPayload?.request?.time_descriptor || null,
    },
  };
}

async function runManualExport(rawOptions, hooks = {}) {
  const options = normalizeOptions(rawOptions);
  const runtimeHooks = createHooks(hooks);
  ensureDir(options.outputBase);
  ensureDir(options.profileDir);

  runtimeHooks.info(`数据输出根目录: ${options.outputBase}`);
  runtimeHooks.info(`浏览器资料目录: ${options.profileDir}`);
  runtimeHooks.info(`抓取日期范围: ${options.startDate} -> ${options.endDate} (${options.targetDates.length} 天)`);

  let context;
  try {
    runtimeHooks.setPhase("launching_browser");
    context = await chromium.launchPersistentContext(options.profileDir, {
      headless: options.headless,
      viewport: { width: 1600, height: 1000 },
    });

    const page = context.pages()[0] || await context.newPage();
    const contextInfo = await resolveAnalysisContext(page, options, runtimeHooks);
    await validateSellerAlignment(context, options, contextInfo, runtimeHooks);
    await validateProductOwnership(context, options, contextInfo, runtimeHooks);
    const listPage = await context.newPage();
    try {
      const productListContext = await resolveProductListContext(listPage, options, runtimeHooks);
      contextInfo.endpointTemplates[ANALYSIS_ENDPOINTS.productList] = productListContext.endpointTemplate;
      if (!contextInfo.templateUrl) {
        contextInfo.templateUrl = productListContext.templateUrl;
      }
      if (!contextInfo.oecSellerId) {
        contextInfo.oecSellerId = productListContext.oecSellerId;
      }
    } finally {
      await listPage.close().catch(() => {});
    }
    runtimeHooks.info(`已解析 oec_seller_id=${contextInfo.oecSellerId || "unknown"}`);

    const result = await exportAnalysisReports(context, options, contextInfo, runtimeHooks);
    runtimeHooks.setPhase("completed", result);
    runtimeHooks.info("");
    runtimeHooks.info("抓取完成:");
    runtimeHooks.info(`- productId: ${options.productId}`);
    runtimeHooks.info(`- range: ${options.startDate} -> ${options.endDate}`);
    runtimeHooks.info(`- totalDates: ${result.totalDates}`);
    runtimeHooks.info(`- productListMetricsCsv: ${result.productListMetricsCsvPath}`);
    runtimeHooks.info(`- dailySummaryCsv: ${result.dailySummaryCsvPath}`);
    runtimeHooks.info(`- creatorCsv: ${result.creatorCsvPath}`);
    runtimeHooks.info(`- contentCsv: ${result.contentCsvPath}`);
    runtimeHooks.info(`- skuCsv: ${result.skuCsvPath}`);
    runtimeHooks.info(`- manifest: ${result.manifestPath}`);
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
  buildAnalysisDetailUrl,
  normalizeOptions,
  parseArgs,
  printHelp,
  runManualExport,
};
