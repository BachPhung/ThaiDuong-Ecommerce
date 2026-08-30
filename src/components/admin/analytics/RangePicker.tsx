import Link from "next/link";
import { RANGE_OPTIONS, type RangeKey } from "@/lib/analytics/range";

/**
 * Bộ chọn khoảng thời gian (7 / 30 / 90 ngày). Mỗi lựa chọn là một <Link> tới
 * cùng trang với ?range=… → không cần JS phía client, có thể bookmark/chia sẻ.
 */

const RangePicker = ({ current }: { current: RangeKey }) => (
  <div className="inline-flex rounded-lg border border-stone-200 bg-white p-1">
    {RANGE_OPTIONS.map((option) => {
      const active = option.key === current;
      return (
        <Link
          key={option.key}
          href={`/admin/analytics?range=${option.key}`}
          aria-current={active ? "page" : undefined}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            active
              ? "bg-primary text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          {option.label}
        </Link>
      );
    })}
  </div>
);

export default RangePicker;
