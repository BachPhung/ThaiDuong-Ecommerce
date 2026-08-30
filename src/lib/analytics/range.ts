/**
 * Khoảng thời gian cho trang thống kê truy cập.
 *
 * Nguồn chân lý duy nhất để quy đổi lựa chọn của người dùng ("7 ngày" / "30
 * ngày" / "90 ngày") thành cặp ngày {since, until} kiểu YYYY-MM-DD mà Cloudflare
 * RUM API nhận. Tách riêng, thuần (pure) và nhận `now` qua tham số để dễ test và
 * tránh rải logic ngày tháng khắp nơi.
 */

export type RangeKey = "7d" | "30d" | "90d";

export const DEFAULT_RANGE: RangeKey = "7d";

export const RANGE_OPTIONS: ReadonlyArray<{
  key: RangeKey;
  label: string;
  days: number;
}> = [
  { key: "7d", label: "7 ngày", days: 7 },
  { key: "30d", label: "30 ngày", days: 30 },
  { key: "90d", label: "90 ngày", days: 90 },
];

/** Chuẩn hoá một query param bất kỳ về RangeKey hợp lệ (mặc định 7 ngày). */
export function parseRangeKey(value: string | undefined | null): RangeKey {
  return RANGE_OPTIONS.find((o) => o.key === value)?.key ?? DEFAULT_RANGE;
}

export interface DateRange {
  /** YYYY-MM-DD, bao gồm ngày này. */
  since: string;
  /** YYYY-MM-DD, bao gồm ngày này (hôm nay). */
  until: string;
  days: number;
}

/** Định dạng Date thành YYYY-MM-DD theo UTC (đúng kiểu Date của RUM API). */
function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/**
 * Quy đổi RangeKey thành {since, until, days}. `until` = hôm nay; `since` = hôm
 * nay lùi (days - 1) ngày để bao đúng `days` ngày (bao gồm hai đầu mút).
 * Dùng mốc UTC cho nhất quán; lệch múi giờ tối đa là ranh giới nửa đêm — chấp
 * nhận được cho báo cáo theo ngày.
 */
export function resolveRange(key: RangeKey, now: Date = new Date()): DateRange {
  const option = RANGE_OPTIONS.find((o) => o.key === key) ?? RANGE_OPTIONS[0];
  const since = new Date(now);
  since.setUTCDate(since.getUTCDate() - (option.days - 1));
  return { since: toIsoDate(since), until: toIsoDate(now), days: option.days };
}
