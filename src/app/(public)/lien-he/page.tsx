import type { Metadata } from "next";
import { ReactNode } from "react";
import {
  IoCallOutline,
  IoChatbubblesOutline,
  IoChevronForward,
  IoLocationOutline,
  IoLogoFacebook,
  IoMailOutline,
  IoNavigateOutline,
  IoShieldCheckmarkOutline,
  IoSwapHorizontalOutline,
  IoTimeOutline,
} from "react-icons/io5";
import Breadcrumb from "@/components/ui/Breadcrumb";
import Container from "@/components/ui/Container";
import StoreMap from "@/components/ui/StoreMap";
import { STORE } from "@/lib/storeInfo";

export const runtime = "edge";

export const metadata: Metadata = {
  title: "Liên hệ",
  description:
    "Liên hệ cửa hàng Thái Dương — Ki ốt số 10 Đường Hoàng Xá, Quốc Oai, Hà Nội. Hotline 0964 66 22 98, mở cửa 7:00–17:00 tất cả các ngày. Ghé xem mẫu trực tiếp, tư vấn miễn phí.",
  alternates: { canonical: "/lien-he" },
};

const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  STORE.mapQuery
)}`;

const TRUST_ITEMS = [
  { Icon: IoChatbubblesOutline, label: "Tư vấn miễn phí" },
  { Icon: IoSwapHorizontalOutline, label: "Đổi trả không giới hạn thời gian" },
  { Icon: IoShieldCheckmarkOutline, label: "Hàng chính hãng" },
];

/** Primary CTA card: the whole card is one link (tel:, Facebook…). */
const CtaCard = ({
  href,
  ariaLabel,
  icon,
  title,
  titleClassName,
  subtitle,
  pillLabel,
  external = false,
}: {
  href: string;
  ariaLabel: string;
  icon: ReactNode;
  title: string;
  titleClassName: string;
  subtitle: string;
  pillLabel: string;
  external?: boolean;
}) => (
  <a
    href={href}
    aria-label={ariaLabel}
    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    className="group flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
  >
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-xl text-white transition-colors group-hover:bg-primary-dark">
      {icon}
    </span>
    <span className="min-w-0 flex-1">
      <span className={`block ${titleClassName}`}>{title}</span>
      <span className="block text-sm text-gray-500">{subtitle}</span>
    </span>
    <span className="flex shrink-0 items-center gap-1 rounded-full bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-primary-dark">
      {pillLabel} <IoChevronForward aria-hidden />
    </span>
  </a>
);

/** Secondary channel: tinted icon disc = one hierarchy step below PhoneCard. */
const ContactRow = ({
  href,
  icon,
  label,
  value,
  external = false,
}: {
  href: string;
  icon: ReactNode;
  label: string;
  value: string;
  external?: boolean;
}) => (
  <a
    href={href}
    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    className="group flex min-h-[44px] items-center gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 shadow-sm transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
  >
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
      {icon}
    </span>
    <span className="min-w-0">
      <span className="block text-xs text-gray-500">{label}</span>
      <span className="block truncate text-sm font-medium text-gray-800 transition-colors group-hover:text-primary">
        {value}
      </span>
    </span>
  </a>
);

const ContactPage = () => (
  <Container className="pb-16 md:pb-24">
    <Breadcrumb
      items={[{ label: "Trang chủ", href: "/" }, { label: "Liên hệ" }]}
      className="mt-10"
    />
    <h1 className="mt-2 text-3xl font-serif font-semibold text-gray-900">
      Liên hệ
    </h1>
    <p className="mt-3 max-w-2xl text-lg leading-relaxed text-gray-600">
      Gọi ngay cho chúng tôi hoặc ghé thẳng cửa hàng — cách nào Thái Dương cũng
      sẵn sàng phục vụ bạn.
    </p>

    <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm text-gray-600">
      {TRUST_ITEMS.map(({ Icon, label }) => (
        <li key={label} className="flex items-center gap-2">
          <Icon className="text-base text-primary" aria-hidden />
          <span className="font-medium">{label}</span>
        </li>
      ))}
    </ul>

    <div className="mt-8 grid gap-8 lg:grid-cols-5 lg:items-stretch">
      {/* Call column */}
      <section className="lg:col-span-2">
        <h2 className="font-serif text-xl font-semibold text-gray-900">
          Gọi hoặc nhắn tin cho chúng tôi
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          Bấm để gọi ngay hoặc nhắn tin Facebook — tư vấn miễn phí, không chờ
          đợi.
        </p>
        <div className="mt-4 space-y-4">
          {STORE.phones.map((p) => (
            <CtaCard
              key={p.tel}
              href={`tel:${p.tel}`}
              ariaLabel={`Gọi số ${p.display} — ${p.contact}`}
              icon={<IoCallOutline aria-hidden />}
              title={p.display}
              titleClassName="text-2xl font-bold tabular-nums text-primary"
              subtitle={p.contact}
              pillLabel="Gọi ngay"
            />
          ))}
          <CtaCard
            href={STORE.facebook}
            external
            ariaLabel="Nhắn tin Facebook cho Thái Dương"
            icon={<IoLogoFacebook aria-hidden />}
            title="Fanpage Thái Dương"
            titleClassName="text-lg font-bold text-primary"
            subtitle="Nhắn tin Facebook cho chúng tôi"
            pillLabel="Nhắn tin"
          />
        </div>

        <h3 className="mt-8 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Kênh liên hệ khác
        </h3>
        <div className="mt-3 space-y-3">
          <ContactRow
            href={`mailto:${STORE.email}`}
            icon={<IoMailOutline />}
            label="Email"
            value={STORE.email}
          />
        </div>
      </section>

      {/* Visit column */}
      <section className="flex flex-col lg:col-span-3">
        <h2 className="font-serif text-xl font-semibold text-gray-900">
          Ghé cửa hàng
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          Mời bạn ghé xem mẫu trực tiếp — chúng tôi tư vấn miễn phí theo đúng
          nhu cầu và ngân sách của bạn.
        </p>
        <div className="mt-4 flex flex-1 flex-col rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="space-y-3 p-5">
            <p className="flex items-start gap-3 text-gray-700">
              <IoLocationOutline
                className="mt-1 shrink-0 text-lg text-primary"
                aria-hidden
              />
              {STORE.address}
            </p>
            <p className="flex items-start gap-3 text-gray-700">
              <IoTimeOutline
                className="mt-1 shrink-0 text-lg text-primary"
                aria-hidden
              />
              Mở cửa {STORE.openingHours}
            </p>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-primary px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <IoNavigateOutline aria-hidden /> Chỉ đường trên Google Maps
            </a>
          </div>
          <div className="flex-1 px-5 pb-5">
            <StoreMap
              query={STORE.mapQuery}
              className="h-full min-h-[280px]"
            />
          </div>
        </div>
      </section>
    </div>
  </Container>
);

export default ContactPage;
