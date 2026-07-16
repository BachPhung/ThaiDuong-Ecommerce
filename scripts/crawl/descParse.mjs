// Rich parser for WooCommerce (Lotus / Tay Ha / Huge) rawDescription
// -> { intro, specs }. NOT for TDM (its rawDescription is a noisy page blob;
// TDM keeps its clean table-based specs).
import { decodeEntities } from "./lib.mjs";

// Known spec labels in this domain. Used to split glued "label: value" runs and
// to recognise real specs. Longest first so "kích thước chậu" wins over "kích thước".
const KNOWN_LABELS = [
  "kích thước cắt đá",
  "kích thước khoét đá",
  "kích thước chậu",
  "kích thước",
  "chất liệu chính",
  "chất liệu",
  "màu sắc",
  "màu",
  "loại sản phẩm",
  "hệ thống xả",
  "lượng nước xả",
  "tâm thoát phân",
  "tâm xả",
  "áp lực nước",
  "kiểu thoát phân",
  "bề mặt",
  "độ dày",
  "trọng lượng",
  "xuất xứ",
  "bảo hành",
  "phụ kiện đi kèm",
  "phụ kiện",
  "tiêu chuẩn",
  "công nghệ",
  "số lỗ",
  "chiều cao",
  "chiều rộng",
  "chiều dài",
  "đường kính",
  "men nano nung",
  "men",
];

// A "label: value" whose label is one of these carries prose, not a spec value.
const PROSE_LABEL =
  /^(mô tả( sản phẩm| ngắn| chi tiết)?|giới thiệu|đặc điểm( nổi bật)?|tính năng( nổi bật)?|ưu điểm|lưu ý|thông tin( sản phẩm| cơ bản| chi tiết)?)$/i;

// A short header line with no useful content.
const HEADER_ONLY =
  /^(thông tin( sản phẩm| cơ bản| chi tiết)?|mô tả( sản phẩm)?|đặc điểm( nổi bật)?|tính năng( nổi bật)?|thông số( kỹ thuật)?|giới thiệu|ưu điểm)\s*:?\s*$/i;

const BOILERPLATE =
  /thông tin shop|shop chuyên|cam kết|giá (tốt|cả|thành)|tận tay|đến tay khách|quý khách|liên hệ|hotline|zalo|fanpage|địa chỉ|điện thoại|số điện|website|trang web|showroom|@|germany standard/i;

const SPEC_JUNK = /liên hệ|hotline|email|địa chỉ|điện thoại|website|@|showroom|thẻ từ khóa|từ khóa|giá thị trường|tình trạng/i;
const CODE_LABEL = /^[A-Za-z]{1,4}-?[A-Za-z]*\d{2,}[A-Za-z]*$/;

const clean = (raw) =>
  decodeEntities(String(raw || "").replace(/&nbsp;/gi, " "))
    .replace(/\s+/g, " ")
    .trim();

const PROSE_LABEL_WORDS = [
  "mô tả sản phẩm",
  "mô tả ngắn",
  "mô tả chi tiết",
  "mô tả",
  "đặc điểm nổi bật",
  "đặc điểm",
  "tính năng nổi bật",
  "tính năng",
  "giới thiệu",
  "ưu điểm",
  "lưu ý",
];

// Insert a break before each known label followed by a colon (splits glued
// "…Chất liệu: Inox Màu: …"), before prose labels ("Mô tả ngắn:"), and before
// runs of ALL-CAPS words (section headers like "ĐẶC ĐIỂM NỔI BẬT").
const breakBeforeLabels = (text) => {
  const esc = (l) => l.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const labelAlt = [...KNOWN_LABELS, ...PROSE_LABEL_WORDS].map(esc).join("|");
  return text
    .replace(/(?:[\p{Lu}\p{Lt}][\p{Lu}\p{Lt}\d]*(?:\s+|$|(?=:))){2,}/gu, "\n")
    .replace(new RegExp(`\\s+(?=(?:${labelAlt})\\s*[:：])`, "giu"), "\n");
};

const isAllCaps = (t) => /\p{Lu}/u.test(t) && !/\p{Ll}/u.test(t);

export const parseDescription = (raw) => {
  const text = breakBeforeLabels(clean(raw));
  const specs = [];
  const seen = new Set();
  const introParts = [];

  const addSpec = (labelRaw, valueRaw) => {
    const label = labelRaw.trim();
    const value = valueRaw.trim();
    const key = label.toLowerCase();
    if (SPEC_JUNK.test(label) || SPEC_JUNK.test(value) || CODE_LABEL.test(label)) return false;
    if (label.length >= 2 && label.length <= 40 && value && value.length <= 120 && !seen.has(key)) {
      seen.add(key);
      specs.push({ label, value });
      return true;
    }
    return false;
  };

  const addIntro = (s) => {
    const t = s.trim().replace(/^[-–•*?:\s]+/, "").replace(/\s*[-–]\s*$/, "").trim();
    if (t.length < 15 || BOILERPLATE.test(t) || HEADER_ONLY.test(t) || isAllCaps(t)) return;
    if (!introParts.some((p) => p.includes(t) || t.includes(p))) introParts.push(t);
  };

  for (const seg of text.split(/\s[-–•*?]\s|\n/)) {
    const s = seg.trim();
    if (!s || BOILERPLATE.test(s) || HEADER_ONLY.test(s)) continue;

    const m = s.match(/^([^:：]{2,40}?)\s*[:：]\s*(.+)$/);
    if (!m) {
      addIntro(s);
      continue;
    }
    const label = m[1].trim();
    const value = m[2].trim();
    if (PROSE_LABEL.test(label)) {
      addIntro(value);
    } else if (value.length <= 120 && !addSpec(label, value)) {
      // rejected as spec (junk/dup) — keep the text so info isn't lost
      addIntro(`${label}: ${value}`);
    } else if (value.length > 120) {
      // spec value with prose glued after it → keep whole thing as prose
      addIntro(`${label}: ${value}`);
    }
  }

  const intro = introParts.join(" ").slice(0, 700).trim();
  return { intro, specs };
};
