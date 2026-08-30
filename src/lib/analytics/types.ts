/**
 * Schema (Zod) và view-model cho dữ liệu thống kê truy cập từ Cloudflare RUM.
 *
 * Nguyên tắc: PARSE, KHÔNG CAST. Mọi phản hồi GraphQL đều được kiểm tại boundary
 * bằng các schema dưới đây trước khi lọt vào phần còn lại của hệ thống — dữ liệu
 * ngoài (API response) không bao giờ được tin tưởng dưới dạng đã-định-kiểu.
 */

import { z } from "zod";

// --- Raw: một dòng nhóm RUM (đã lọc bot ở tầng query) ---

/** Dòng tổng quan / chuỗi thời gian: có count (lượt xem) + visits (lượt vào). */
const rumCountRow = z.object({
  count: z.number(),
  sum: z.object({ visits: z.number() }),
});

/** Dòng chuỗi thời gian: thêm ngày. */
const rumTimeseriesRow = rumCountRow.extend({
  dimensions: z.object({ date: z.string() }),
});

/**
 * Dòng bảng xếp hạng: chỉ cần count + một nhãn. Query alias mọi dimension
 * (requestPath / countryName / refererHost / deviceType) về đúng tên `label`,
 * nên tất cả bảng xếp hạng dùng chung một schema này.
 */
const rumRankRow = z.object({
  count: z.number(),
  dimensions: z.object({ label: z.string() }),
});

const rumAccount = z.object({
  overview: z.array(rumCountRow),
  timeseries: z.array(rumTimeseriesRow),
  topPages: z.array(rumRankRow),
  countries: z.array(rumRankRow),
  referrers: z.array(rumRankRow),
  devices: z.array(rumRankRow),
});

/** Phản hồi GraphQL đầy đủ của Cloudflare (data có thể null khi có errors). */
export const dashboardResponseSchema = z.object({
  data: z
    .object({
      viewer: z.object({ accounts: z.array(rumAccount) }),
    })
    .nullable(),
  errors: z
    .array(z.object({ message: z.string() }))
    .nullable()
    .optional(),
});

export type RumAccount = z.infer<typeof rumAccount>;

// --- View-model: hình dạng gọn mà UI tiêu thụ ---

export interface AnalyticsOverview {
  /** Lượt truy cập (phiên vào từ site khác). */
  visits: number;
  /** Tổng số trang người thật đã xem. */
  pageViews: number;
}

export interface TimePoint {
  /** YYYY-MM-DD. */
  date: string;
  visits: number;
  pageViews: number;
}

export interface RankRow {
  label: string;
  pageViews: number;
}

export interface AnalyticsDashboard {
  overview: AnalyticsOverview;
  timeseries: TimePoint[];
  topPages: RankRow[];
  countries: RankRow[];
  referrers: RankRow[];
  devices: RankRow[];
}

/** Dashboard rỗng — dùng khi tài khoản chưa có dữ liệu RUM nào. */
export function emptyDashboard(): AnalyticsDashboard {
  return {
    overview: { visits: 0, pageViews: 0 },
    timeseries: [],
    topPages: [],
    countries: [],
    referrers: [],
    devices: [],
  };
}
