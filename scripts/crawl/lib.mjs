// Shared crawling helpers. No external deps beyond jsdom (already in the project).
import { JSDOM, VirtualConsole } from "jsdom";
import { mkdir, writeFile, access } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import path from "node:path";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/126.0 Safari/537.36";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Fetch a URL as text, retrying on transient failures. */
export const fetchText = async (url, { retries = 3, delay = 800 } = {}) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": UA, "Accept-Language": "vi,en;q=0.8" },
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      if (attempt === retries) throw new Error(`fetch ${url}: ${err.message}`);
      await sleep(delay * attempt);
    }
  }
  throw new Error("unreachable");
};

// jsdom logs "Could not parse CSS stylesheet" for modern CSS it can't handle;
// that noise is irrelevant to text/DOM extraction, so we silence it.
const silentConsole = new VirtualConsole();
export const parse = (html) =>
  new JSDOM(html, { virtualConsole: silentConsole }).window.document;

const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/** Decode HTML entities that appear literally inside JSON-LD strings. */
export const decodeEntities = (str) => {
  if (!str) return str;
  return str
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(parseInt(n, 10)))
    .replace(/&([a-z]+);/gi, (m, name) => NAMED_ENTITIES[name.toLowerCase()] ?? m)
    .trim();
};

/** Normalize schema.org image (string | {url} | array of either) to URLs. */
export const toImageUrls = (image) => {
  const one = (v) => (typeof v === "string" ? v : v && typeof v.url === "string" ? v.url : null);
  const arr = Array.isArray(image) ? image : [image];
  return arr.map(one).filter((u) => typeof u === "string" && u.length > 0);
};

/** All JSON-LD nodes flattened out of @graph wrappers. */
export const jsonLdNodes = (doc) => {
  const nodes = [];
  for (const s of doc.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const j = JSON.parse(s.textContent);
      const graph = j["@graph"] || (Array.isArray(j) ? j : [j]);
      for (const n of graph) nodes.push(n);
    } catch {
      /* malformed JSON-LD blocks are skipped, not fatal */
    }
  }
  return nodes;
};

export const findProductNode = (doc) =>
  jsonLdNodes(doc).find((n) => {
    const t = n["@type"];
    return t === "Product" || (Array.isArray(t) && t.includes("Product"));
  }) || null;

/** WooCommerce numeric price string ("7.350.000₫") -> number, or null. */
export const parseVndPrice = (raw) => {
  if (raw == null) return null;
  const digits = String(raw).replace(/[^\d]/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return Number.isFinite(n) && n > 0 ? n : null;
};

const slugify = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "item";

export { slugify };

/**
 * Split a supplier description blob into spec rows (label/value) and leftover
 * prose. Suppliers list specs as "- Kích thước: 680 x 370" separated by " - "
 * or newlines. We keep only segments that look like "label: value".
 */
export const extractSpecs = (text) => {
  if (!text) return { specs: [], intro: "" };
  const decoded = decodeEntities(text.replace(/\s+/g, " ").trim());
  // Runs of 2+ ALL-CAPS words are section headers ("THÔNG SỐ KỸ THUẬT",
  // "ĐẶC ĐIỂM NỔI BẬT"); turn them into breaks so they don't bleed into a
  // neighbouring label or value.
  const cleaned = decoded.replace(
    /(?:[\p{Lu}\p{Lt}][\p{Lu}\p{Lt}\d]*(?:\s+|$)){2,}/gu,
    "\n"
  );
  const specs = [];
  const seen = new Set();
  // Contact / marketing lines that look like specs but aren't (common on Huge).
  const junk =
    /liên hệ|hotline|email|địa chỉ|điện thoại|số điện|website|trang web|@|showroom|germany standard|thông tin sản phẩm|tên sản phẩm/i;
  // Product codes (H-STE28, KS8043U) captured as a label are not real specs.
  const codeLabel = /^[A-Za-z]{1,4}-?[A-Za-z]*\d{2,}[A-Za-z]*$/;
  const add = (labelRaw, valueRaw) => {
    const label = labelRaw.trim();
    const value = valueRaw.trim();
    const key = label.toLowerCase();
    if (junk.test(label) || junk.test(value) || codeLabel.test(label)) return;
    if (label.length >= 2 && label.length <= 40 && value && value.length <= 120 && !seen.has(key)) {
      seen.add(key);
      specs.push({ label, value });
    }
  };
  // A value runs until the next capitalized "Label:" begins, or the segment ends.
  const glued = /([\p{Lu}\p{Lt}][^:：]{1,34}?)\s*[:：]\s*(.+?)(?=\s+[\p{Lu}\p{Lt}][^:：]{0,34}?\s*[:：]|$)/gu;
  for (const seg of cleaned.split(/\s[-–•*?]\s|\n/)) {
    const s = seg.trim();
    const colons = (s.match(/[:：]/g) || []).length;
    if (colons === 0) continue;
    if (colons === 1) {
      // Clean single "label: value" pair.
      const m = s.match(/^([^:：]{2,40}?)\s*[:：]\s*(.+)$/);
      if (m) add(m[1], m[2]);
    } else {
      // Several specs glued into one segment with no separator.
      for (const m of s.matchAll(glued)) add(m[1], m[2]);
    }
  }
  return { specs, intro: "" };
};

/** Download images into <destDir>/<slug>/ and return local relative paths. */
export const downloadImages = async (urls, destDir, slug) => {
  const dir = path.join(destDir, "images", slug);
  await mkdir(dir, { recursive: true });
  const saved = [];
  let i = 0;
  for (const url of urls) {
    if (typeof url !== "string" || !url) continue;
    i++;
    const ext = (url.split("?")[0].match(/\.(jpe?g|png|webp|gif)$/i)?.[1] || "jpg").toLowerCase();
    const file = path.join(dir, `${i}.${ext}`);
    try {
      // Idempotent: keep an already-downloaded image so re-runs stay cheap.
      try {
        await access(file);
        saved.push(path.relative(destDir, file));
        continue;
      } catch {
        /* not downloaded yet */
      }
      const res = await fetch(url, {
        headers: { "User-Agent": UA },
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await pipeline(res.body, createWriteStream(file));
      saved.push(path.relative(destDir, file));
    } catch (err) {
      saved.push({ url, error: err.message });
    }
  }
  return saved;
};

export const writeJson = async (destDir, name, data) => {
  await mkdir(destDir, { recursive: true });
  const file = path.join(destDir, name);
  await writeFile(file, JSON.stringify(data, null, 2), "utf8");
  return file;
};

export { sleep };
