import type { Metadata } from "next";
import PolicyPage, {
  PolicyContact,
  PolicySection,
} from "@/components/PolicyPage";
import StoreMap from "@/components/ui/StoreMap";
import { STORE } from "@/lib/storeInfo";

export const runtime = "edge";

export const metadata: Metadata = {
  title: "Về Chúng Tôi",
  description:
    "Thái Dương — cửa hàng gạch ốp lát, thiết bị vệ sinh và vật liệu xây dựng chính hãng tại Quốc Oai, Hà Nội. Xem mẫu trực tiếp, tư vấn tận tình, đổi trả không giới hạn thời gian.",
  alternates: { canonical: "/gioi-thieu" },
};

const AboutPage = () => (
  <PolicyPage
    title="Về Chúng Tôi"
    intro="Thái Dương là cửa hàng gạch ốp lát, thiết bị vệ sinh và vật liệu xây dựng tại Quốc Oai, Hà Nội — nơi bà con có thể đến xem tận mắt, sờ tận tay từng mẫu sản phẩm trước khi quyết định."
  >
    <PolicySection title="Chúng tôi là ai">
      <p>
        {STORE.legalName} phục vụ khách hàng khu vực Quốc Oai và các vùng lân
        cận với đầy đủ các mặt hàng cho ngôi nhà của bạn: gạch ốp lát, thiết bị
        vệ sinh, bình nóng lạnh, chậu rửa, bồn tắm và nhiều loại vật liệu xây
        dựng khác.
      </p>
      <p>
        Chúng tôi tin rằng xây nhà là chuyện hệ trọng cả đời — nên từng viên
        gạch, từng món thiết bị bán ra đều phải là <strong>hàng chính hãng</strong>,
        nguồn gốc rõ ràng, giá cả minh bạch.
      </p>
    </PolicySection>

    <PolicySection title="Vì sao khách hàng tin chọn Thái Dương">
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <strong>Hàng chính hãng, chất lượng thật</strong> — sản phẩm từ các
          thương hiệu uy tín, có nguồn gốc rõ ràng.
        </li>
        <li>
          <strong>Xem mẫu trực tiếp tại cửa hàng</strong> — ảnh trên mạng đẹp
          đến đâu cũng không bằng tận mắt nhìn, tận tay chạm.
        </li>
        <li>
          <strong>Tư vấn tận tình theo công trình</strong> — bạn chỉ cần mô tả
          căn phòng, chúng tôi giúp chọn mẫu phù hợp với nhu cầu và ngân sách.
        </li>
        <li>
          <strong>Đổi trả không giới hạn thời gian</strong> — mua về chưa ưng,
          cứ mang ra đổi. Sự hài lòng của bạn là ưu tiên hàng đầu của chúng
          tôi.
        </li>
        <li>
          <strong>Giá minh bạch</strong> — báo giá rõ ràng ngay từ đầu, không
          phát sinh bất ngờ.
        </li>
      </ul>
    </PolicySection>

    <PolicySection title="Cam kết của chúng tôi">
      <p>
        Uy tín là thứ Thái Dương xây dựng từng ngày, qua từng đơn hàng. Nếu có
        bất cứ điều gì khiến bạn chưa hài lòng, hãy nói với chúng tôi — chúng
        tôi sẽ tìm cách giải quyết thoả đáng nhất cho bạn, bởi một khách hàng
        vui vẻ quay lại đáng giá hơn mọi lời quảng cáo.
      </p>
    </PolicySection>

    <PolicySection title="Ghé thăm cửa hàng">
      <p>
        {STORE.address}
        <br />
        Mở cửa {STORE.openingHours}.
      </p>
      <StoreMap query={STORE.mapQuery} className="h-[280px]" />
    </PolicySection>

    <PolicyContact />
  </PolicyPage>
);

export default AboutPage;
