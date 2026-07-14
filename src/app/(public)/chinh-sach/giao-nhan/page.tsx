import type { Metadata } from "next";
import PolicyPage, {
  PolicyContact,
  PolicySection,
} from "@/components/PolicyPage";
import { STORE } from "@/lib/storeInfo";

export const runtime = "edge";

export const metadata: Metadata = {
  title: "Chính sách giao nhận hàng",
  description:
    "Nhận hàng trực tiếp tại cửa hàng Thái Dương (Quốc Oai, Hà Nội) hoặc giao tận công trình khu vực lân cận. Kiểm tra hàng thoải mái khi nhận, vỡ hỏng do vận chuyển được đổi ngay.",
  alternates: { canonical: "/chinh-sach/giao-nhan" },
};

const DeliveryPolicyPage = () => (
  <PolicyPage
    title="Chính sách giao nhận hàng"
    intro="Bạn có thể nhận hàng ngay tại cửa hàng hoặc để Thái Dương giao tận nơi — cách nào chúng tôi cũng đảm bảo hàng đến tay bạn nguyên vẹn, đúng hẹn."
  >
    <PolicySection title="Nhận hàng tại cửa hàng">
      <p>
        Cách nhanh nhất: ghé cửa hàng tại {STORE.address}, xem trực tiếp và
        mang hàng về ngay. Cửa hàng mở cửa {STORE.openingHours} — bạn đến lúc
        nào chúng tôi cũng sẵn sàng phục vụ.
      </p>
    </PolicySection>

    <PolicySection title="Giao hàng tận nơi">
      <ul className="list-disc space-y-2 pl-5">
        <li>
          Thái Dương hỗ trợ giao hàng tận công trình trong khu vực Quốc Oai và
          các vùng lân cận;
        </li>
        <li>
          Phí vận chuyển (nếu có) tuỳ theo khoảng cách và khối lượng hàng —
          chúng tôi luôn <strong>báo rõ ràng trước khi chốt đơn</strong>,
          không có phụ phí bất ngờ;
        </li>
        <li>
          Thời gian giao được hẹn cụ thể khi đặt hàng, và chúng tôi sẽ gọi
          trước khi đến để bạn chủ động sắp xếp.
        </li>
      </ul>
    </PolicySection>

    <PolicySection title="Kiểm tra hàng khi nhận">
      <p>
        Bạn cứ kiểm tra hàng thoải mái trước khi nhận — đếm đủ số lượng, xem
        kỹ từng thùng. Nếu có sản phẩm nứt vỡ, trầy xước do vận chuyển, chúng
        tôi <strong>đổi ngay sản phẩm mới, hoàn toàn miễn phí</strong>. Hàng
        đến tay bạn phải là hàng nguyên vẹn.
      </p>
    </PolicySection>

    <PolicyContact />
  </PolicyPage>
);

export default DeliveryPolicyPage;
