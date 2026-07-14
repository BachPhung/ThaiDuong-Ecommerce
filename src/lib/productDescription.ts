export type SpecRow = { label: string; value: string };

export type ParsedDescription = {
  intro: string;
  specs: SpecRow[];
};

/** Longest plausible spec label ("Kích thước", "Đơn vị tính"…). */
const MAX_LABEL_LENGTH = 40;
const MAX_LABEL_WORDS = 6;

const decodeEntities = (text: string): string =>
  text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");

/** For text-node and double-quoted-attribute content. */
const escapeHtml = (text: string): string =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const stripTags = (html: string): string =>
  decodeEntities(html.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

/**
 * Legacy Wix descriptions often glue spec lines together
 * ("…Prime 9516Chủng Loại : Gạch…"). Insert a line break where a lowercase
 * letter/digit is immediately followed by a capitalized label ending in ":".
 * \p{Ll}/\p{Lu} (not the À-Ỹ range, which interleaves cases and symbols
 * like ×) so only a true lowercase/digit→Uppercase-label boundary splits.
 */
const splitGluedSpecs = (text: string): string =>
  text.replace(
    /([\p{Ll}\p{Nd}²³%)\]])(\p{Lu}[^:\n]{0,30}\s*:)/gu,
    "$1\n$2"
  );

const looksLikeSpecLine = (line: string): boolean => {
  const colonAt = line.indexOf(":");
  if (colonAt <= 0) return false;
  const label = line.slice(0, colonAt).trim();
  return (
    label.length > 0 &&
    label.length <= MAX_LABEL_LENGTH &&
    label.split(/\s+/).length <= MAX_LABEL_WORDS
  );
};

const toSpecRow = (line: string): SpecRow => {
  const colonAt = line.indexOf(":");
  if (colonAt <= 0) return { label: "", value: line.trim() };
  return {
    label: line.slice(0, colonAt).trim(),
    value: line.slice(colonAt + 1).trim(),
  };
};

/**
 * Legacy path for descriptions that don't use our serialized structure:
 * split into lines and classify "Label : Value" lines as specs. A single
 * colon line among prose is kept as intro (an intro like "Lưu ý: hàng chính
 * hãng" must not silently migrate into the spec table); two or more
 * spec-like lines is a strong signal of a real spec dump.
 */
function parseLegacyText(text: string): ParsedDescription {
  const lines = splitGluedSpecs(text)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const specLines = lines.filter(looksLikeSpecLine);
  if (specLines.length < 2) {
    return { intro: lines.join("\n"), specs: [] };
  }
  return {
    intro: lines.filter((l) => !looksLikeSpecLine(l)).join("\n"),
    specs: specLines.map(toSpecRow),
  };
}

/**
 * Parse a product description (HTML or plain text) into an intro paragraph +
 * spec rows, so the admin form never shows raw HTML.
 *
 * HTML produced by serializeDescription is parsed from structure — <p> is
 * intro (verbatim, colons allowed), <li> is one spec row — and round-trips
 * losslessly. Anything else goes through the best-effort legacy parser.
 */
export function parseDescription(html: string): ParsedDescription {
  const liContents = Array.from(html.matchAll(/<li[^>]*>(.*?)<\/li>/gis)).map(
    (m) => stripTags(m[1])
  );

  if (liContents.length) {
    const intro = Array.from(html.matchAll(/<p[^>]*>(.*?)<\/p>/gis))
      .map((m) => stripTags(m[1]))
      .filter(Boolean)
      .join("\n");
    return { intro, specs: liContents.filter(Boolean).map(toSpecRow) };
  }

  const text = decodeEntities(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
      .replace(/<[^>]*>/g, "")
  );
  return parseLegacyText(text);
}

/** Clean, storefront-ready HTML: intro paragraph(s) + spec list. */
export function serializeDescription({
  intro,
  specs,
}: ParsedDescription): string {
  const paragraphs = intro
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<p>${escapeHtml(line)}</p>`);

  const rows = specs
    .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
    .filter((s) => s.label || s.value)
    .map(
      (s) =>
        `<li><strong>${escapeHtml(s.label)}:</strong> ${escapeHtml(s.value)}</li>`
    );

  const list = rows.length ? `<ul>${rows.join("")}</ul>` : "";
  return [...paragraphs, list].filter(Boolean).join("");
}
