import type { Metadata } from "next";
import PolicyPage, {
  PolicyContact,
  PolicySection,
} from "@/components/PolicyPage";
import { SITE_HOST } from "@/lib/siteConfig";

export const runtime = "edge";

export const metadata: Metadata = {
  title: "Chính sách thanh toán",
  description:
    "Thanh toán tại cửa hàng Thái Dương bằng tiền mặt hoặc chuyển khoản — đơn giản, minh bạch. Website chỉ giới thiệu sản phẩm, không thanh toán online.",
  alternates: { canonical: "/chinh-sach/thanh-toan" },
};

const PaymentPolicyPage = () => (
  <PolicyPage
    title="Chính sách thanh toán"
    intro="Thanh toán tại Thái Dương rất đơn giản: tiền mặt hoặc chuyển khoản, giá cả rõ ràng ngay từ đầu."
  >
    <PolicySection title="Các hình thức thanh toán">
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <strong>Tiền mặt</strong> — thanh toán trực tiếp tại cửa hàng hoặc
          khi nhận hàng;
        </li>
        <li>
          <strong>Chuyển khoản ngân hàng</strong> — thông tin tài khoản được
          chúng tôi cung cấp trực tiếp khi bạn mua hàng.
        </li>
      </ul>
      <p>
        Giá được báo rõ ràng và chốt trước khi thanh toán — không phát sinh
        thêm bất kỳ khoản nào ngoài thoả thuận.
      </p>
    </PolicySection>

    <PolicySection title="Website không thanh toán online">
      <p>
        Website {SITE_HOST} chỉ dùng để <strong>giới thiệu sản phẩm</strong>;
        mọi giao dịch mua bán đều diễn ra trực tiếp tại cửa hàng hoặc qua trao
        đổi trực tiếp với chúng tôi.
      </p>
      <p>
        Vì vậy, xin lưu ý để tránh lừa đảo: Thái Dương{" "}
        <strong>không bao giờ</strong> gửi link thanh toán online, không yêu
        cầu bạn cung cấp mã OTP hay thông tin thẻ. Nếu nhận được yêu cầu như
        vậy nhân danh Thái Dương, bạn hãy gọi ngay cho chúng tôi để xác minh.
      </p>
    </PolicySection>

    <PolicySection title="Hoá đơn, chứng từ">
      <p>
        Bạn cần hoá đơn cho công trình? Vui lòng báo trước khi thanh toán để
        chúng tôi chuẩn bị đầy đủ chứng từ theo yêu cầu.
      </p>
    </PolicySection>

    <PolicyContact />
  </PolicyPage>
);

export default PaymentPolicyPage;
