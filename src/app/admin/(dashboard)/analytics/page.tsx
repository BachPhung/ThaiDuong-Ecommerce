import { getAnalyticsDashboard } from "@/lib/analytics/cloudflareRum";
import { parseRangeKey } from "@/lib/analytics/range";
import type { AnalyticsDashboard } from "@/lib/analytics/types";
import OverviewCards from "@/components/admin/analytics/OverviewCards";
import TrendChart from "@/components/admin/analytics/TrendChart";
import RankTable from "@/components/admin/analytics/RankTable";
import RangePicker from "@/components/admin/analytics/RangePicker";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/**
 * Trang thống kê truy cập thật (không đếm bot/fetch).
 *
 * Server Component: gọi thẳng tầng dữ liệu, token Cloudflare ở lại server. Được
 * bảo vệ bởi middleware admin (mọi /admin/* yêu cầu phiên đăng nhập). Lỗi tải
 * dữ liệu được bắt tại đây và hiển thị thân thiện — trang vẫn mở (fail-open).
 */
export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: { range?: string | string[] };
}) {
  const rawRange = Array.isArray(searchParams.range)
    ? searchParams.range[0]
    : searchParams.range;
  const range = parseRangeKey(rawRange);

  let data: AnalyticsDashboard | null = null;
  let error: string | null = null;
  try {
    data = await getAnalyticsDashboard(range);
  } catch (e) {
    error = e instanceof Error ? e.message : "Không tải được dữ liệu thống kê.";
    console.error("[admin/analytics]", e);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-medium text-primary">
            Thống kê truy cập
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Chỉ tính khách bằng trình duyệt thật — đã loại bot &amp; crawler.
            Nguồn: Cloudflare Web Analytics (số liệu ước tính do lấy mẫu).
          </p>
        </div>
        <RangePicker current={range} />
      </header>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Không tải được dữ liệu thống kê: {error}
        </div>
      )}

      {data && (
        <>
          <OverviewCards overview={data.overview} />

          <section className="rounded-xl border border-stone-200 bg-white p-5">
            <h2 className="mb-4 text-sm font-semibold text-gray-700">
              Lượt xem theo ngày
            </h2>
            <TrendChart points={data.timeseries} />
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <RankTable title="Trang được xem nhiều nhất" rows={data.topPages} />
            <RankTable title="Quốc gia" rows={data.countries} />
            <RankTable title="Nguồn truy cập" rows={data.referrers} />
            <RankTable title="Thiết bị" rows={data.devices} />
          </div>
        </>
      )}
    </div>
  );
}
