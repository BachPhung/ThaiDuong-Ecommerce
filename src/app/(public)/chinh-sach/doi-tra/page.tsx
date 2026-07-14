import type { Metadata } from "next";
import PolicyPage, {
  PolicyContact,
  PolicySection,
} from "@/components/PolicyPage";

export const runtime = "edge";

export const metadata: Metadata = {
  title: "Chính sách đổi trả hàng",
  description:
    "Thái Dương nhận đổi trả sản phẩm không giới hạn thời gian — mua về chưa ưng, cứ mang ra đổi. Điều kiện đơn giản, thủ tục nhanh gọn tại cửa hàng.",
  alternates: { canonical: "/chinh-sach/doi-tra" },
};

const ReturnPolicyPage = () => (
  <PolicyPage
    title="Chính sách đổi trả hàng"
    intro="Mua về chưa ưng ý? Cứ mang ra đổi — Thái Dương nhận đổi trả không giới hạn thời gian, vì sự hài lòng của bạn luôn là ưu tiên hàng đầu."
  >
    <PolicySection title="Đổi trả không giới hạn thời gian">
      <p>
        Khác với nhiều nơi chỉ nhận đổi trong 3–7 ngày, Thái Dương{" "}
        <strong>không đặt giới hạn thời gian đổi trả</strong>. Dù bạn mua tuần
        trước hay tháng trước, chỉ cần sản phẩm còn nguyên vẹn, chúng tôi luôn
        vui vẻ nhận đổi. Chúng tôi hiểu rằng khi xây sửa nhà, kế hoạch có thể
        thay đổi — thừa vài thùng gạch, đổi mẫu khác hợp hơn… là chuyện rất
        bình thường.
      </p>
    </PolicySection>

    <PolicySection title="Điều kiện đổi trả — đơn giản thôi">
      <p>
        Để chúng tôi có thể tiếp tục phục vụ những khách hàng sau bằng sản
        phẩm tốt nhất, sản phẩm đổi trả chỉ cần:
      </p>
      <ul className="list-disc space-y-2 pl-5">
        <li>Còn nguyên vẹn, chưa qua sử dụng hoặc lắp đặt;</li>
        <li>Còn nguyên bao bì, tem mác như khi nhận hàng (nếu có).</li>
      </ul>
      <p>
        Với gạch ốp lát: những thùng chưa khui, chưa lát đều đổi trả được bình
        thường.
      </p>
    </PolicySection>

    <PolicySection title="Cách đổi trả">
      <ul className="list-disc space-y-2 pl-5">
        <li>
          Mang sản phẩm tới cửa hàng, hoặc gọi trước cho chúng tôi để được hỗ
          trợ nhanh nhất;
        </li>
        <li>
          Bạn có thể <strong>đổi sang sản phẩm khác</strong> (bù hoặc nhận lại
          phần chênh lệch) hoặc <strong>nhận hoàn tiền</strong>;
        </li>
        <li>Thủ tục nhanh gọn, giải quyết ngay tại chỗ.</li>
      </ul>
    </PolicySection>

    <PolicySection title="Trường hợp đặc biệt">
      <p>
        Với hàng đặt riêng theo yêu cầu (mẫu đặt hãng sản xuất riêng, số lượng
        lớn…), bạn hãy trao đổi trực tiếp với chúng tôi — Thái Dương luôn cố
        gắng tìm phương án thoả đáng nhất cho cả hai bên, không để bạn chịu
        thiệt.
      </p>
    </PolicySection>

    <PolicyContact />
  </PolicyPage>
);

export default ReturnPolicyPage;
