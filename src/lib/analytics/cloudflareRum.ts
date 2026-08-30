import "server-only";

import { resolveRange, type RangeKey } from "./range";
import {
  dashboardResponseSchema,
  emptyDashboard,
  type AnalyticsDashboard,
  type RankRow,
  type RumAccount,
} from "./types";

/**
 * Đọc thống kê "người thật" từ Cloudflare Web Analytics (dataset RUM).
 *
 * Vì sao đáng tin để đếm NGƯỜI THẬT (không phải fetch/bot):
 *  - RUM chỉ ghi khi có beacon JS chạy trong trình duyệt thật → bot không chạy
 *    JS bị loại tự nhiên.
 *  - Query luôn thêm `bot: 0` để loại nốt các bot cao cấp có chạy JS mà
 *    Cloudflare đã gắn cờ.
 *
 * Token nằm ở server (server-only) và không bao giờ ra client. Toàn bộ dashboard
 * lấy trong MỘT request GraphQL (nhiều alias) → một điểm lỗi, một lần parse.
 */

const CF_GRAPHQL_ENDPOINT = "https://api.cloudflare.com/client/v4/graphql";

/** Cache phản hồi RUM 5 phút — số liệu thay đổi chậm, đỡ gọi API lặp lại. */
const CACHE_TTL_SECONDS = 300;

interface CfConfig {
  token: string;
  accountTag: string;
  siteTag: string;
}

function readConfig(): CfConfig {
  const token = process.env.CF_ANALYTICS_API_TOKEN;
  const accountTag = process.env.CF_ACCOUNT_TAG;
  const siteTag = process.env.CF_RUM_SITE_TAG;
  if (!token || !accountTag || !siteTag) {
    throw new Error(
      "Thiếu cấu hình Cloudflare Analytics. Đặt CF_ANALYTICS_API_TOKEN, " +
        "CF_ACCOUNT_TAG và CF_RUM_SITE_TAG trong môi trường (Cloudflare Pages / .env.local)."
    );
  }
  return { token, accountTag, siteTag };
}

// Cùng một filter cho mọi alias: đúng site, loại bot, trong khoảng ngày.
const ROW_FILTER =
  "{ siteTag: $siteTag, bot: 0, date_geq: $since, date_leq: $until }";

const DASHBOARD_QUERY = `
query Dashboard($accountTag: String!, $siteTag: String!, $since: Date!, $until: Date!) {
  viewer {
    accounts(filter: { accountTag: $accountTag }) {
      overview: rumPageloadEventsAdaptiveGroups(
        limit: 1
        filter: ${ROW_FILTER}
      ) { count sum { visits } }
      timeseries: rumPageloadEventsAdaptiveGroups(
        limit: 100
        orderBy: [date_ASC]
        filter: ${ROW_FILTER}
      ) { count sum { visits } dimensions { date } }
      topPages: rumPageloadEventsAdaptiveGroups(
        limit: 10
        orderBy: [count_DESC]
        filter: ${ROW_FILTER}
      ) { count dimensions { label: requestPath } }
      countries: rumPageloadEventsAdaptiveGroups(
        limit: 10
        orderBy: [count_DESC]
        filter: ${ROW_FILTER}
      ) { count dimensions { label: countryName } }
      referrers: rumPageloadEventsAdaptiveGroups(
        limit: 10
        orderBy: [count_DESC]
        filter: ${ROW_FILTER}
      ) { count dimensions { label: refererHost } }
      devices: rumPageloadEventsAdaptiveGroups(
        limit: 10
        orderBy: [count_DESC]
        filter: ${ROW_FILTER}
      ) { count dimensions { label: deviceType } }
    }
  }
}`;

/** Chuyển các dòng xếp hạng thô thành RankRow, gán nhãn mặc định khi trống. */
function toRankRows(
  rows: RumAccount["topPages"],
  emptyLabel: string
): RankRow[] {
  return rows.map((r) => ({
    label: r.dimensions.label || emptyLabel,
    pageViews: r.count,
  }));
}

function mapAccount(account: RumAccount): AnalyticsDashboard {
  const overviewRow = account.overview[0];
  return {
    overview: {
      pageViews: overviewRow?.count ?? 0,
      visits: overviewRow?.sum.visits ?? 0,
    },
    timeseries: account.timeseries.map((r) => ({
      date: r.dimensions.date,
      pageViews: r.count,
      visits: r.sum.visits,
    })),
    topPages: toRankRows(account.topPages, "(không rõ)"),
    countries: toRankRows(account.countries, "(không rõ)"),
    referrers: toRankRows(account.referrers, "Truy cập trực tiếp"),
    devices: toRankRows(account.devices, "(không rõ)"),
  };
}

/**
 * Lấy toàn bộ dữ liệu dashboard cho một khoảng thời gian. Ném lỗi có thông điệp
 * tiếng Việt khi thiếu cấu hình, API lỗi, hoặc phản hồi sai schema — trang gọi
 * hàm này chịu trách nhiệm bắt và hiển thị trạng thái lỗi thân thiện.
 */
export async function getAnalyticsDashboard(
  rangeKey: RangeKey
): Promise<AnalyticsDashboard> {
  const { token, accountTag, siteTag } = readConfig();
  const { since, until } = resolveRange(rangeKey);

  const res = await fetch(CF_GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      query: DASHBOARD_QUERY,
      variables: { accountTag, siteTag, since, until },
    }),
    next: { revalidate: CACHE_TTL_SECONDS },
  });

  if (!res.ok) {
    throw new Error(`Cloudflare API trả lỗi HTTP ${res.status}`);
  }

  const parsed = dashboardResponseSchema.parse(await res.json());

  if (parsed.errors && parsed.errors.length > 0) {
    throw new Error(
      "Cloudflare API báo lỗi: " +
        parsed.errors.map((e) => e.message).join("; ")
    );
  }

  const account = parsed.data?.viewer.accounts[0];
  return account ? mapAccount(account) : emptyDashboard();
}
