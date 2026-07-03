# CLAUDE.md

Hướng dẫn cho Claude Code khi làm việc trong repo này.

## Bối cảnh dự án

- **Stack:** Next.js 14 (App Router) + TypeScript + Tailwind CSS. Dữ liệu sản phẩm từ Wix SDK.
- **Mục đích:** Web **giới thiệu sản phẩm** cho khách hàng (tiếng Việt). Khách mua **trực tiếp tại cửa hàng** → **không** có giỏ hàng / thanh toán online. Đừng thêm nút "Add to Cart" hay checkout.

## Nguyên tắc UI (BẮT BUỘC)

### 1. Ưu tiên component tái sử dụng
Trước khi viết JSX inline cho một phần tử UI có thể lặp lại (button, badge, giá, card, ô chọn option, section title, divider…), **tách thành component tái sử dụng** thay vì copy-paste markup + class Tailwind.

- Primitives dùng chung đặt trong `src/components/ui/` (tạo thư mục nếu chưa có): ví dụ `Button.tsx`, `Badge.tsx`, `Price.tsx`, `SectionDivider.tsx`.
- Component theo tính năng đặt trong `src/components/` (như hiện tại).
- Component nhận **props**, không hardcode nội dung; giữ nhỏ, một trách nhiệm (tham chiếu quy tắc file nhỏ < 400 dòng).
- Nếu thấy cùng một khối markup xuất hiện ≥ 2 lần → tách ra ngay.

### 2. Consistent design — chỉ dùng design token
- Màu **phải** lấy từ `tailwind.config.ts`: `primary` (`#2d5a41`, `light`/`dark`), `accent.gold`, `accent.warm`, `beige`, `green`. **Không** hardcode hex trong component và **không** dùng class không tồn tại trong config (bài học: class `lama` cũ resolve thành rỗng).
- Nếu cần màu ngữ nghĩa mới (success/danger…), thêm token vào `tailwind.config.ts` rồi dùng, đừng rải hex.
- Spacing theo nhịp 4/8; icon dùng SVG (`react-icons`) — **không** dùng emoji làm icon.
- Giữ đồng nhất bo góc, shadow, cỡ chữ, khoảng cách giữa các trang.

### 3. Accessibility mặc định
- Phần tử tương tác là `<button>`/`<a>` thật (không phải `<div onClick>`); có `focus-visible` ring, `aria-label` cho control chỉ có icon, touch target ≥ 44px.
- Ảnh có nghĩa cần `alt` mô tả; ảnh trang trí `alt=""`.
- Không truyền đạt thông tin **chỉ** bằng màu.

## Công cụ thiết kế

Dùng skill **`ui-ux-pro-max`** cho mọi quyết định thiết kế/UX (chọn style, màu, typography, review UI). Skill nằm ở `.claude/skills/ui-ux-pro-max/`.

## Chất lượng

- `npx tsc --noEmit` và `npx next lint` phải sạch trước khi báo hoàn tất.
- Không để `console.log` hay code chết (commented-out) trong file source.
- Chỉ commit/push khi người dùng yêu cầu.
