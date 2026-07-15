// Shared crawling helpers. No external deps beyond jsdom (already in the project).
import { JSDOM } from "jsdom";
import { mkdir, writeFile } from "node:fs/promises";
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

export const parse = (html) => new JSDOM(html).window.document;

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
  const cleaned = text.replace(/\s+/g, " ").trim();
  // Break on bullet-ish separators the suppliers use.
  const segments = cleaned
    .split(/\s[-–•?]\s|\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const specs = [];
  const prose = [];
  for (const seg of segments) {
    const m = seg.match(/^([^:]{2,40}?)\s*[:：]\s*(.+)$/);
    if (m && m[2].length <= 120) {
      specs.push({ label: m[1].trim(), value: m[2].trim() });
    } else {
      prose.push(seg);
    }
  }
  return { specs, intro: prose.join(". ").slice(0, 500) };
};

/** Download images into <destDir>/<slug>/ and return local relative paths. */
export const downloadImages = async (urls, destDir, slug) => {
  const dir = path.join(destDir, "images", slug);
  await mkdir(dir, { recursive: true });
  const saved = [];
  let i = 0;
  for (const url of urls) {
    i++;
    const ext = (url.split("?")[0].match(/\.(jpe?g|png|webp|gif)$/i)?.[1] || "jpg").toLowerCase();
    const file = path.join(dir, `${i}.${ext}`);
    try {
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
