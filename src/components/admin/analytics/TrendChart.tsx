import type { TimePoint } from "@/lib/analytics/types";

/**
 * Biểu đồ cột lượt xem trang theo ngày. Vẽ bằng div + Tailwind (không thêm thư
 * viện chart). Mỗi cột có `title` để xem chi tiết khi rê chuột; kèm bảng
 * sr-only để hỗ trợ trình đọc màn hình.
 */

/** YYYY-MM-DD → DD/MM cho nhãn trục. */
function toDayLabel(isoDate: string): string {
  const [, month, day] = isoDate.split("-");
  return month && day ? `${day}/${month}` : isoDate;
}

const TrendChart = ({ points }: { points: TimePoint[] }) => {
  if (points.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-gray-400">
        Chưa có lượt xem nào trong khoảng thời gian này.
      </p>
    );
  }

  const max = Math.max(...points.map((p) => p.pageViews), 1);
  const first = toDayLabel(points[0].date);
  const last = toDayLabel(points[points.length - 1].date);

  return (
    <figure>
      <div className="flex h-40 items-end gap-1" role="presentation">
        {points.map((p) => (
          <div
            key={p.date}
            className="flex flex-1 items-end"
            title={`${toDayLabel(p.date)}: ${p.pageViews} lượt xem · ${p.visits} lượt truy cập`}
          >
            <div
              className="w-full rounded-t bg-primary/80 transition-colors hover:bg-primary"
              style={{ height: `${Math.max((p.pageViews / max) * 100, 2)}%` }}
              aria-hidden
            />
          </div>
        ))}
      </div>

      <figcaption className="mt-2 flex justify-between text-xs text-gray-400">
        <span>{first}</span>
        <span>Cao nhất: {max} lượt xem/ngày</span>
        <span>{last}</span>
      </figcaption>

      <table className="sr-only">
        <caption>Lượt xem trang theo ngày</caption>
        <thead>
          <tr>
            <th>Ngày</th>
            <th>Lượt xem</th>
            <th>Lượt truy cập</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.date}>
              <td>{toDayLabel(p.date)}</td>
              <td>{p.pageViews}</td>
              <td>{p.visits}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
};

export default TrendChart;
