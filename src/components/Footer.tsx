import Image from "next/image";
import Link from "next/link";
import StoreMap from "./ui/StoreMap";
import Container from "./ui/Container";
import { STORE } from "@/lib/storeInfo";

const Footer = () => {
  return (
    <footer className="py-12 md:py-14 bg-green text-sm text-stone-300 border-t-4 border-accent-gold">
      <Container>
        {/* TOP */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10">
          {/* LEFT */}
          <div className="md:col-span-4 flex flex-col gap-4">
            <Link
              href="/"
              aria-label="Thái Dương - Trang chủ"
              className="flex items-center gap-3 shrink-0"
            >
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
            <p className="mt-1">{STORE.address}</p>
            <a
              href={`mailto:${STORE.email}`}
              className="font-semibold text-white hover:text-accent-gold transition-colors"
            >
              {STORE.email}
            </a>
            {STORE.phones.map((p) => (
              <a
                key={p.tel}
                href={`tel:${p.tel}`}
                className="font-semibold text-white hover:text-accent-gold transition-colors"
              >
                {p.display} ({p.contact})
              </a>
            ))}
          </div>
          {/* DỊCH VỤ */}
          <div className="md:col-span-2 flex flex-col">
            <h3 className="font-medium text-base text-white">DỊCH VỤ</h3>
            <div className="mt-4 flex flex-col gap-3">
              <Link
                href="/gioi-thieu"
                className="hover:text-white transition-colors"
              >
                Về Chúng Tôi
              </Link>
              <Link
                href="/lien-he"
                className="hover:text-white transition-colors"
              >
                Liên hệ
              </Link>
            </div>
          </div>
          {/* HƯỚNG DẪN MUA HÀNG */}
          <div className="md:col-span-3 flex flex-col">
            <h3 className="font-medium text-base text-white">
              HƯỚNG DẪN MUA HÀNG
            </h3>
            <div className="mt-4 flex flex-col gap-3">
              <Link
                href="/chinh-sach/giao-nhan"
                className="hover:text-white transition-colors"
              >
                Chính sách giao nhận hàng
              </Link>
              <Link
                href="/chinh-sach/doi-tra"
                className="hover:text-white transition-colors"
              >
                Chính sách đổi trả hàng
              </Link>
              <Link
                href="/chinh-sach/bao-hanh"
                className="hover:text-white transition-colors"
              >
                Chính sách bảo hành
              </Link>
              <Link
                href="/chinh-sach/thanh-toan"
                className="hover:text-white transition-colors"
              >
                Chính sách thanh toán
              </Link>
            </div>
          </div>
          {/* CỬA HÀNG - MAP */}
          <div className="md:col-span-3 flex flex-col">
            <h3 className="font-medium text-base text-white">CỬA HÀNG</h3>
            <StoreMap query={STORE.mapQuery} className="mt-4 h-[200px]" />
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
      </Container>
    </footer>
  );
};

export default Footer;
