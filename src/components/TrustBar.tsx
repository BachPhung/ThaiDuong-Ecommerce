import {
  IoShieldCheckmarkOutline,
  IoCarOutline,
  IoRibbonOutline,
  IoStorefrontOutline,
} from "react-icons/io5";
import type { IconType } from "react-icons";
import Container from "./ui/Container";

type TrustItem = { icon: IconType; title: string; sub: string };

const ITEMS: TrustItem[] = [
  { icon: IoShieldCheckmarkOutline, title: "Hàng chính hãng", sub: "Đầy đủ CO-CQ" },
  { icon: IoCarOutline, title: "Giao lắp tận nơi", sub: "Hà Nội & lân cận" },
  { icon: IoRibbonOutline, title: "Bảo hành dài hạn", sub: "Theo tiêu chuẩn hãng" },
  { icon: IoStorefrontOutline, title: "Xem mẫu tại cửa hàng", sub: "7:00–17:00 hằng ngày" },
];

const TrustBar = () => (
  <Container className="py-8 md:py-12">
    <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#d9e5dd] bg-[#f4f7f2] p-6 lg:grid-cols-4">
      {ITEMS.map(({ icon: Icon, title, sub }) => (
        <div key={title} className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <Icon className="text-xl text-primary" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-stone-800">{title}</p>
            <p className="text-sm text-stone-500">{sub}</p>
          </div>
        </div>
      ))}
    </div>
  </Container>
);

export default TrustBar;
