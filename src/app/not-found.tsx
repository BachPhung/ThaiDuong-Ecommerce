import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="font-serif text-6xl text-primary">404</p>
      <h1 className="font-serif text-2xl text-gray-900">
        Không tìm thấy trang
      </h1>
      <p className="max-w-md text-sm text-gray-500">
        Trang bạn tìm không tồn tại hoặc đã được di chuyển. Mời bạn xem các sản
        phẩm của Thái Dương.
      </p>
      <div className="mt-2 flex gap-3">
        <Link
          href="/"
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-light"
        >
          Về trang chủ
        </Link>
        <Link
          href="/list"
          className="rounded-md px-4 py-2 text-sm font-medium text-primary ring-1 ring-primary transition-colors hover:bg-primary/5"
        >
          Xem sản phẩm
        </Link>
      </div>
    </div>
  );
}
