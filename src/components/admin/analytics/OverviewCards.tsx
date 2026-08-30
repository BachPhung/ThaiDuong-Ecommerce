import { IoEyeOutline, IoPeopleOutline } from "react-icons/io5";
import type { IconType } from "react-icons";
import type { AnalyticsOverview } from "@/lib/analytics/types";

/**
 * Hai thẻ số liệu tổng quan: Lượt truy cập (phiên) và Lượt xem trang.
 * Cả hai đều là NGƯỜI THẬT (đã lọc bot ở tầng dữ liệu).
 */

const numberFormat = new Intl.NumberFormat("vi-VN");

const StatCard = ({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: IconType;
  label: string;
  value: number;
  hint: string;
}) => (
  <div className="rounded-xl border border-stone-200 bg-white p-5">
    <div className="flex items-center gap-2 text-gray-500">
      <Icon className="text-lg text-primary" aria-hidden />
      <span className="text-sm font-medium">{label}</span>
    </div>
    <div className="mt-2 text-3xl font-semibold text-primary">
      {numberFormat.format(value)}
    </div>
    <p className="mt-1 text-xs text-gray-400">{hint}</p>
  </div>
);

const OverviewCards = ({ overview }: { overview: AnalyticsOverview }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
    <StatCard
      icon={IoPeopleOutline}
      label="Lượt truy cập"
      value={overview.visits}
      hint="Phiên khách vào website từ nguồn bên ngoài"
    />
    <StatCard
      icon={IoEyeOutline}
      label="Lượt xem trang"
      value={overview.pageViews}
      hint="Tổng số trang khách thật đã xem"
    />
  </div>
);

export default OverviewCards;
