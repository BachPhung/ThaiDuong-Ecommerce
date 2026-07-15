import { ReactNode } from "react";
import { IoCallOutline, IoMailOutline } from "react-icons/io5";
import Breadcrumb from "@/components/ui/Breadcrumb";
import Container from "@/components/ui/Container";
import { STORE } from "@/lib/storeInfo";

/** Shared shell for static content pages (about + policies). */
const PolicyPage = ({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) => (
  <Container className="pb-16 md:pb-24">
    <Breadcrumb
      items={[{ label: "Trang chủ", href: "/" }, { label: title }]}
      className="mt-10"
    />
    <h1 className="mt-2 text-3xl font-serif font-semibold text-gray-900">
      {title}
    </h1>
    {intro && (
      <p className="mt-3 max-w-2xl text-lg leading-relaxed text-gray-600">
        {intro}
      </p>
    )}
    <div className="mt-8 max-w-3xl space-y-8">{children}</div>
  </Container>
);

export const PolicySection = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <section>
    <h2 className="mb-3 font-serif text-xl font-semibold text-gray-900">
      {title}
    </h2>
    <div className="space-y-3 leading-relaxed text-gray-700">{children}</div>
  </section>
);

/** Contact block shown at the bottom of every policy page. */
export const PolicyContact = () => (
  <section className="rounded-xl border border-stone-200 bg-stone-50 p-5">
    <h2 className="mb-2 font-serif text-lg font-semibold text-gray-900">
      Cần hỗ trợ? Chúng tôi luôn sẵn lòng
    </h2>
    <p className="mb-3 text-sm text-gray-600">
      Mọi thắc mắc, bạn cứ gọi hoặc ghé cửa hàng — chúng tôi sẽ hỗ trợ ngay,
      không chờ đợi.
    </p>
    <ul className="space-y-2 text-sm text-gray-700">
      {STORE.phones.map((p) => (
        <li key={p.tel} className="flex items-center gap-2">
          <IoCallOutline className="text-primary" />
          <a
            href={`tel:${p.tel}`}
            className="font-medium text-primary hover:underline"
          >
            {p.display}
          </a>
          <span className="text-gray-500">({p.contact})</span>
        </li>
      ))}
      <li className="flex items-center gap-2">
        <IoMailOutline className="text-primary" />
        <a
          href={`mailto:${STORE.email}`}
          className="font-medium text-primary hover:underline"
        >
          {STORE.email}
        </a>
      </li>
    </ul>
    <p className="mt-3 text-sm text-gray-500">
      {STORE.address} · Mở cửa {STORE.openingHours}
    </p>
  </section>
);

export default PolicyPage;
