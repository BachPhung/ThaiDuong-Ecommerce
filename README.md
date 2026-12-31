# Thái Dương — Website giới thiệu sản phẩm

Website **giới thiệu sản phẩm** vật liệu xây dựng cho cửa hàng Thái Dương
([thaiduong.pages.dev](https://thaiduong.pages.dev)). Khách xem sản phẩm online và
**mua trực tiếp tại cửa hàng** — nên site **không** có giỏ hàng hay thanh toán
online.

## Công nghệ

- **Next.js 14** (App Router) + **TypeScript** + **Tailwind CSS**
- Dữ liệu sản phẩm/danh mục từ **Wix SDK** (`@wix/stores`, `@wix/ecom`,
  `@wix/data`, `@wix/categories`)
- Validate bằng **Zod** tại mọi boundary (dữ liệu ngoài không tin tưởng dạng
  đã-định-kiểu)
- Deploy trên **Cloudflare Pages** (một số route chạy `runtime = "edge"`; ảnh
  dùng custom loader của Wix CDN — xem `src/lib/wixImageLoader.ts`)

## Cấu trúc chính

```
src/
  app/
    (public)/        # Trang khách: trang chủ, danh sách, chi tiết sản phẩm, chính sách…
    admin/           # Khu quản trị (bảo vệ bằng phiên đăng nhập)
    api/             # Route handler (vd search-index)
  components/        # Component theo tính năng
    ui/              # Primitive tái sử dụng (Button, Price, Badge…)
    admin/           # Component khu quản trị
  lib/               # Logic domain, truy cập dữ liệu (repository), tiện ích
  middleware.ts      # Bảo vệ /admin/* + canonical hoá URL sản phẩm
```

## Bắt đầu

```bash
npm install
cp .env.example .env.local   # rồi điền giá trị (xem bảng bên dưới)
npm run dev                  # http://localhost:3000
```

Scripts: `npm run dev` · `npm run build` · `npm start` · `npm run lint`.

## Biến môi trường

Đặt trong `.env.local` (local) và trong Cloudflare Pages (Preview + Production).
Không commit giá trị thật — `.env`/`.env.local` đã bị `.gitignore` chặn.

| Biến | Bắt buộc | Mô tả |
|---|---|---|
| `NEXT_PUBLIC_WIX_CLIENT_ID` | ✅ | Wix client id (public) để đọc dữ liệu storefront |
| `WIX_API_KEY` | ✅ | Wix API key (server-only) để ghi sản phẩm/danh mục |
| `WIX_SITE_ID` | ✅ | Wix Site ID |
| `ADMIN_PASSWORD` | ✅ | Mật khẩu đăng nhập `/admin` |
| `ADMIN_COOKIE_SECRET` | ✅ | Chuỗi bí mật ≥ 16 ký tự để ký cookie phiên admin (`openssl rand -hex 32`) |
| `NEXT_PUBLIC_BASE_URL` | ✅ (prod) | Domain thật (vd `https://thaiduong.pages.dev`) cho canonical/sitemap/robots |
| `CF_ANALYTICS_API_TOKEN` | cho trang Thống kê | Token Cloudflare read-only, quyền *Account · Account Analytics · Read* |
| `CF_ACCOUNT_TAG` | cho trang Thống kê | Account tag Cloudflare (không bí mật) |
| `CF_RUM_SITE_TAG` | cho trang Thống kê | Site tag của Cloudflare Web Analytics (không bí mật) |

## Khu quản trị (`/admin`)

Bảo vệ bằng phiên đăng nhập (HMAC cookie, kiểm ở `middleware.ts` cho mọi
`/admin/*`). Các trang:

- **Trang chủ** — cấu hình các rail hiển thị ngoài trang chủ
- **Sản phẩm** — quản lý sản phẩm/danh mục (qua Wix)
- **Khuyến mãi** — chiến dịch flash sale
- **Thống kê** — lượt truy cập người thật (xem dưới)

## Thống kê truy cập — `/admin/analytics`

Đếm **lượt truy cập của NGƯỜI THẬT**, không đếm request/fetch/bot.

- Nguồn dữ liệu: **Cloudflare Web Analytics (RUM)** — beacon JS chỉ chạy trên
  trình duyệt thật, nên bot không chạy JS bị loại tự nhiên; query còn thêm
  filter `bot: 0` để loại nốt bot có chạy JS.
- Trang là **Server Component** đọc Cloudflare GraphQL Analytics API — token nằm
  ở server, không ra client. Lỗi được bắt và hiển thị thân thiện (fail-open),
  trang không crash.
- Chỉ số **trung thực**: *Lượt truy cập* (`visits`) và *Lượt xem trang*
  (`count`). RUM không cung cấp unique-visitor nên site **không** hiển thị con
  số đó.
- Tầng dữ liệu gọn trong 3 file: `src/lib/analytics/{range,types,cloudflareRum}.ts`.

> Lưu ý: số người thật thường **nhỏ hơn nhiều** so với tổng request thô (phần
> lớn traffic là crawler/bot). Số nhỏ ở đây là đúng thực tế, không phải lỗi.

## Chất lượng

Trước khi báo hoàn tất, cả hai lệnh phải sạch:

```bash
npx tsc --noEmit
npx next lint
```

Nguyên tắc: component tái sử dụng thay vì copy JSX; chỉ dùng design token trong
`tailwind.config.ts` (không hardcode hex); accessibility mặc định. Chi tiết ở
[`CLAUDE.md`](./CLAUDE.md).

## Quy trình nhánh & deploy

```
feature/* ──PR──▶ staging ──PR──▶ main (production)
```

- Nhánh tính năng mở PR vào `staging` để test trên bản deploy staging.
- Sau khi test đạt, mở PR `staging` → `main` để phát hành production.
- Cloudflare Pages tự build & deploy theo nhánh; đảm bảo biến môi trường đã set
  cho đúng môi trường (Preview cho staging, Production cho `main`).
