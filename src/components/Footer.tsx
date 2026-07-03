import Image from "next/image";
import Link from "next/link";

const Footer = () => {
  return (
    <div className="py-24 px-4 md:px-8 lg:px-16 xl:px-32 2xl:px-64 bg-beige text-sm mt-24">
      {/* TOP */}
      <div className="flex flex-col md:flex-row justify-between gap-24">
        {/* LEFT */}
        <div className="w-full md:w-1/2 lg:w-1/4 flex flex-col gap-8">
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <Image src="/logo.png" alt="Logo" width={48} height={48} />
            <div className="hidden lg:block">
              <div className="text-2xl font-serif tracking-wider text-primary">
                THÁI DƯƠNG
              </div>
              <div className="text-xs text-gray-500 tracking-wide">
                GẠCH ỐP LÁT · THIẾT BỊ VỆ SINH · VẬT LIỆU XÂY DỰNG
              </div>
            </div>
          </Link>
          <p>
            Ki ốt số 10 Đường Hoàng Xá, Xã Quốc Oai, Thành phố Hà Nội, Việt Nam
          </p>
          <span className="font-semibold">thaiduong.ltd.co@gmail.com</span>
          <span className="font-semibold">0964 66 22 98 (Mr. Dương)</span>
          <span className="font-semibold">0974 498 568 (Mrs. Xuyến)</span>
        </div>
        {/* CENTER */}
        <div className="hidden lg:flex justify-between w-1/2">
          <div className="flex flex-col">
            <h2 className="font-medium text-lg">DỊCH VỤ</h2>
            <div className="mt-4 flex flex-col gap-6">
              <Link href="">Về Chúng Tôi</Link>
            </div>
          </div>
          <div className="flex flex-col">
            <h2 className="font-medium text-lg">HƯỚNG DẪN MUA HÀNG</h2>
            <div className=" mt-4 flex flex-col gap-6">
              <Link href="">Chính sách giao nhận hàng</Link>
              <Link href="">Chính sách đổi trả hàng</Link>
              <Link href="">Chính sách bảo hành</Link>
              <Link href="">Chính sách thanh toán</Link>
            </div>
          </div>
        </div>
        {/* RIGHT */}
      </div>
      {/* BOTTOM */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-8 mt-16">
        <div className="">© 2025 Thái Duơng</div>
        <div className="flex flex-col gap-8 md:flex-row">
          <div className="">
            <span className="text-gray-500 mr-4">Ngôn ngữ</span>
            <span className="font-medium">Tiếng Việt</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Footer;
