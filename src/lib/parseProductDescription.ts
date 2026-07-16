/**
 * Parse a Wix product description (free text or the light HTML the admin
 * stores) into three display regions for the product page: a lead paragraph,
 * a bullet feature list, and a spec table.
 *
 * The input is never trusted to be well-formed: it may be empty, plain text, a
 * spec-only dump, or `<p>…</p><ul><li>…</li></ul>`. Vietnamese text and
 * diacritics are preserved verbatim — nothing is translated or reworded.
 *
 * Worked examples (see the sample "CHẬU ĐÚC 10048" description):
 *
 * 1. "Chậu rửa bát đa năng. Sản phẩm dập liền nguyên khối. Bộ xả inox giúp
 *     ngăn mùi hôi. Chống ồn, chống ngưng tụ nước. Lòng chậu sâu. Có máy rửa
 *     cốc chén. Chất liệu: Inox. Kích thước chậu: 1000×480×220mm"
 *    → lead   = "Chậu rửa bát đa năng. Sản phẩm dập liền nguyên khối."
 *      features = ["Bộ xả inox giúp ngăn mùi hôi", "Chống ồn, chống ngưng tụ
 *                  nước", "Lòng chậu sâu", "Có máy rửa cốc chén"]
 *      specs  = [{Chất liệu, Inox}, {Kích thước chậu, 1000×480×220mm}]
 *
 * 2. "Chất liệu: Porcelain. Bề mặt: Men matt. Kích thước: 600x1200mm"
 *    → lead = "", features = [], specs = [Chất liệu, Kích thước] (Bề mặt is not
 *      a recognised label → dropped from specs, kept only if it were prose).
 *
 * 3. "" (empty) → { lead: "", features: [], specs: [] } (page renders nothing).
 *
 * 4. "<p>Vòi 1 lỗ, thiết kế tinh tế. Mạ chống gỉ.</p>" (no specs)
 *    → lead = "Vòi 1 lỗ, thiết kế tinh tế.", features = ["Mạ chống gỉ"],
 *      specs = [].
 */

export type ProductSpec = { label: string; value: string };

export type ParsedProductDescription = {
  lead: string;
  features: string[];
  specs: ProductSpec[];
};

/**
 * Labels recognised as spec rows (case-insensitive; may carry an extra word,
 * e.g. "Kích thước chậu"). Superset of the required core labels (Chất liệu,
 * Kích thước, Màu, Bảo hành, Thương hiệu, Công nghệ, Bộ xả, Xuất xứ, Trọng
 * lượng) plus the vocabulary that actually appears in this catalogue's data so
 * real specs (Bề mặt, Độ dày, Van…) land in the table instead of the prose.
 * Longer, more specific labels first so "Kích thước cắt đá" wins over "Kích thước".
 */
const SPEC_LABELS = [
  "Chất liệu",
  "Kích thước cắt đá",
  "Kích thước khoét đá",
  "Kích thước chậu",
  "Kích thước",
  "Màu sắc",
  "Màu",
  "Bảo hành",
  "Thương hiệu",
  "Công nghệ",
  "Bộ xả",
  "Xuất xứ",
  "Trọng lượng",
  "Bề mặt",
  "Độ dày",
  "Kiểu lắp đặt",
  "Van nhiệt độ",
  "Van",
  "Cartridge",
  "Phụ kiện đi kèm",
  "Phụ kiện",
  "Số hố",
  "Số lỗ",
  "Hệ thống xả",
  "Hệ thống thoát",
  "Lượng nước xả",
  "Áp lực nước",
  "Tâm xả",
  "Tâm thoát phân",
  "Kiểu thoát phân",
  "Loại sản phẩm",
  "Tiêu chuẩn",
  "Men",
];

const LABEL_ALT = SPEC_LABELS.map((l) => l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");

const htmlToText = (raw: string): string =>
  raw
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li|ul|ol|div|h[1-6]|tr|table)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/gi, "'");

/** A segment is a spec when it is "<known label…>: <short value>" with no
 *  sentence break in the value (a long prose value stays prose). */
const asSpec = (segment: string): ProductSpec | null => {
  const m = segment.match(/^\s*([^:：]{2,40}?)\s*[:：]\s*(.+)$/);
  if (!m) return null;
  const label = m[1].trim();
  const value = m[2].trim();
  const known = new RegExp(`^(?:${LABEL_ALT})\\b`, "iu").test(label);
  // Reject a value that is really prose (a sentence break) or absurdly long.
  if (!known || value.length > 140 || /\.\s/.test(value)) return null;
  return { label, value };
};

export function parseProductDescription(raw: string): ParsedProductDescription {
  if (!raw || !raw.trim()) return { lead: "", features: [], specs: [] };

  // Break glued labels ("…hiệu quả Màu: Inox…") onto their own segment so a
  // clean glued spec separates; a label whose value runs into prose still ends
  // up classified as prose below.
  const text = htmlToText(raw).replace(
    new RegExp(`(?<=\\S)\\s+(?=(?:${LABEL_ALT})[^:：\\n]{0,20}[:：])`, "giu"),
    "\n"
  );

  const segments = text
    .split(/\n|(?<=[.!?;])\s+/)
    .map((s) => s.trim().replace(/^[-–•*·]+\s*/, "").replace(/\s+/g, " "))
    .filter((s) => s.length >= 4);

  const specs: ProductSpec[] = [];
  const prose: string[] = [];
  const seenSpec = new Set<string>();
  const seenProse = new Set<string>();

  for (const seg of segments) {
    const spec = asSpec(seg);
    if (spec) {
      const key = spec.label.toLowerCase();
      if (!seenSpec.has(key)) {
        seenSpec.add(key);
        specs.push(spec);
      }
      continue;
    }
    // Strip a trailing sentence period for cleaner bullets, keep other content.
    const clean = seg.replace(/\s*[.。]\s*$/, "").trim();
    const key = clean.toLowerCase();
    if (clean.length >= 4 && !seenProse.has(key)) {
      seenProse.add(key);
      prose.push(clean);
    }
  }

  // First 1–2 prose sentences form the lead; the rest become features.
  const leadCount = prose.length > 3 ? 2 : 1;
  const lead = prose.slice(0, leadCount).join(". ");
  const features = prose.slice(leadCount);

  return { lead, features, specs };
}
