import Image from "next/image";
import Link from "next/link";
import StoreMap from "./ui/StoreMap";

const STORE_ADDRESS =
  "Ki ốt số 10 Đường Hoàng Xá, Xã Quốc Oai, Thành phố Hà Nội, Việt Nam";

// Points to the business's Google Maps listing (not just the geocoded street)
const STORE_MAP_QUERY =
  "Công Ty TNHH Dịch Vụ Thương Mại Tổng Hợp Thái Dương, Quốc Oai, Hà Nội";

const Footer = () => {
  return (
    <footer className="py-12 md:py-14 px-4 md:px-8 lg:px-16 xl:px-24 2xl:px-32 bg-green text-sm text-stone-300 border-t-4 border-accent-gold">
      {/* TOP */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10">
        {/* LEFT */}
        <div className="md:col-span-4 flex flex-col gap-4">
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <Image src="/logo.png" alt="" width={44} height={44} />
            <div className="hidden lg:block">
              <div className="text-xl font-serif tracking-wider text-white">
                THÁI DƯƠNG
              </div>
              <div className="text-xs text-stone-400 tracking-wide">
                GẠCH ỐP LÁT · THIẾT BỊ VỆ SINH · VẬT LIỆU XÂY DỰNG
              </div>
            </div>
          </Link>
          <p className="mt-1">{STORE_ADDRESS}</p>
          <a
            href="mailto:thaiduong.ltd.co@gmail.com"
            className="font-semibold text-white hover:text-accent-gold transition-colors"
          >
            thaiduong.ltd.co@gmail.com
          </a>
          <a
            href="tel:+84964662298"
            className="font-semibold text-white hover:text-accent-gold transition-colors"
          >
            0964 66 22 98 (Mr. Dương)
          </a>
          <a
            href="tel:+84974498568"
            className="font-semibold text-white hover:text-accent-gold transition-colors"
          >
            0974 498 568 (Mrs. Xuyến)
          </a>
        </div>
        {/* DỊCH VỤ */}
        <div className="md:col-span-2 flex flex-col">
          <h3 className="font-medium text-base text-white">DỊCH VỤ</h3>
          <div className="mt-4 flex flex-col gap-3">
            <Link href="" className="hover:text-white transition-colors">
              Về Chúng Tôi
            </Link>
          </div>
        </div>
        {/* HƯỚNG DẪN MUA HÀNG */}
        <div className="md:col-span-3 flex flex-col">
          <h3 className="font-medium text-base text-white">
            HƯỚNG DẪN MUA HÀNG
          </h3>
          <div className="mt-4 flex flex-col gap-3">
            <Link href="" className="hover:text-white transition-colors">
              Chính sách giao nhận hàng
            </Link>
            <Link href="" className="hover:text-white transition-colors">
              Chính sách đổi trả hàng
            </Link>
            <Link href="" className="hover:text-white transition-colors">
              Chính sách bảo hành
            </Link>
            <Link href="" className="hover:text-white transition-colors">
              Chính sách thanh toán
            </Link>
          </div>
        </div>
        {/* CỬA HÀNG - MAP */}
        <div className="md:col-span-3 flex flex-col">
          <h3 className="font-medium text-base text-white">CỬA HÀNG</h3>
          <StoreMap query={STORE_MAP_QUERY} className="mt-4 h-[200px]" />
        </div>
      </div>
      {/* BOTTOM */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 mt-10 pt-6 border-t border-white/10">
        <div>© 2025 Thái Dương</div>
        <div>
          <span className="text-stone-400 mr-4">Ngôn ngữ</span>
          <span className="font-medium text-white">Tiếng Việt</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
