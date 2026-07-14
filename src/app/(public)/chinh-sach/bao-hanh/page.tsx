import type { Metadata } from "next";
import PolicyPage, {
  PolicyContact,
  PolicySection,
} from "@/components/PolicyPage";

export const runtime = "edge";

export const metadata: Metadata = {
  title: "Chính sách bảo hành",
  description:
    "Mọi sản phẩm tại Thái Dương đều là hàng chính hãng, được bảo hành theo chính sách của nhà sản xuất. Chúng tôi thay bạn làm việc với hãng — nhanh gọn, không phiền hà.",
  alternates: { canonical: "/chinh-sach/bao-hanh" },
};

const WarrantyPolicyPage = () => (
  <PolicyPage
    title="Chính sách bảo hành"
    intro="Mua hàng chính hãng tại Thái Dương, bạn được hưởng trọn vẹn chế độ bảo hành của nhà sản xuất — và chúng tôi sẽ thay bạn lo mọi thủ tục."
  >
    <PolicySection title="Bảo hành chính hãng">
      <p>
        Tất cả sản phẩm bán tại Thái Dương đều là hàng chính hãng, được bảo
        hành theo đúng chính sách của từng nhà sản xuất. Thời hạn và phạm vi
        bảo hành tuỳ theo loại sản phẩm và thương hiệu — chúng tôi sẽ thông
        báo rõ khi bạn mua hàng, kèm phiếu bảo hành hoặc hoá đơn để làm căn
        cứ.
      </p>
    </PolicySection>

    <PolicySection title="Chúng tôi lo thủ tục thay bạn">
      <p>
        Khi sản phẩm gặp trục trặc trong thời gian bảo hành, bạn{" "}
        <strong>không cần tự liên hệ hãng</strong> — chỉ cần gọi hoặc mang sản
        phẩm tới cửa hàng:
      </p>
      <ul className="list-disc space-y-2 pl-5">
        <li>Thái Dương tiếp nhận và kiểm tra tình trạng sản phẩm;</li>
        <li>
          Chúng tôi thay bạn làm việc với nhà sản xuất và theo sát tiến độ;
        </li>
        <li>
          Sản phẩm lỗi do nhà sản xuất sẽ được sửa chữa hoặc đổi mới theo
          chính sách của hãng.
        </li>
      </ul>
    </PolicySection>

    <PolicySection title="Ngoài thời gian bảo hành thì sao?">
      <p>
        Hết hạn bảo hành không có nghĩa là hết hỗ trợ. Bạn cứ liên hệ, chúng
        tôi sẵn lòng tư vấn cách khắc phục, giới thiệu thợ hoặc linh kiện thay
        thế phù hợp — đã là khách của Thái Dương thì lúc nào cũng được hỗ trợ
        tận tình.
      </p>
    </PolicySection>

    <PolicyContact />
  </PolicyPage>
);

export default WarrantyPolicyPage;
