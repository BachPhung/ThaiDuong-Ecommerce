import type { RankRow } from "@/lib/analytics/types";

/**
 * Bảng xếp hạng tái sử dụng: top trang / quốc gia / nguồn truy cập / thiết bị.
 * Mỗi dòng có thanh nền tỉ lệ theo giá trị lớn nhất để so sánh nhanh bằng mắt.
 */

const numberFormat = new Intl.NumberFormat("vi-VN");

const RankTable = ({
  title,
  rows,
  valueLabel = "Lượt xem",
}: {
  title: string;
  rows: RankRow[];
  valueLabel?: string;
}) => {
  const max = Math.max(...rows.map((r) => r.pageViews), 1);

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5">
      <h3 className="mb-3 text-sm font-semibold text-gray-700">{title}</h3>

      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-400">Chưa có dữ liệu.</p>
      ) : (
        <ul className="space-y-1">
          {rows.map((row) => (
            <li key={row.label} className="relative">
              <div
                className="absolute inset-y-0 left-0 rounded bg-primary/10"
                style={{ width: `${(row.pageViews / max) * 100}%` }}
                aria-hidden
              />
              <div className="relative flex items-center justify-between gap-3 px-2 py-1.5 text-sm">
                <span className="truncate text-gray-700" title={row.label}>
                  {row.label}
                </span>
                <span className="shrink-0 font-medium tabular-nums text-primary">
                  {numberFormat.format(row.pageViews)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      <span className="sr-only">{valueLabel}</span>
    </div>
  );
};

export default RankTable;
