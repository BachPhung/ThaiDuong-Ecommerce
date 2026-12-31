import type { Metadata } from "next";
import HeroCarousel from "@/components/HeroCarousel";
import CategoryDepartmentCards from "@/components/CategoryDepartmentCards";
import ProductRail from "@/components/ProductRail";
import TrustBar from "@/components/TrustBar";
import Container from "@/components/ui/Container";
import { getHomepageRailsData } from "@/lib/homepageData";
import { BASE_URL, absoluteUrl } from "@/lib/siteConfig";
import { STORE } from "@/lib/storeInfo";

export const runtime = "edge";

// Keep Next's own fetch cache away from the Wix calls. The rails and category
// cards fetch before anything reads cookies/headers, so Next would wrap each of
// those requests in a cache read and a cache write — and on Cloudflare Pages
// those go to a cache host that does not exist. Each still counts against the
// Worker limit of 50 subrequests per invocation, which tripled the cost of a
// cold render and emptied the page ("Too many subrequests"). Caching here is
// done by `cached()` (Cache API).
export const fetchCache = "force-no-store";

// Next.js 14 replaces the parent openGraph object wholesale when a page sets
// one, so every field must be repeated here — a sparse override would strip
// the layout's og:title/description/image.
const HOME_TITLE =
  "Thái Dương - Gạch ốp lát, thiết bị vệ sinh & vật liệu xây dựng";
const HOME_DESCRIPTION =
  "Thái Dương — cửa hàng gạch ốp lát, thiết bị vệ sinh và vật liệu xây dựng chính hãng tại Quốc Oai, Hà Nội. Xem mẫu trực tiếp tại cửa hàng, tư vấn miễn phí.";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: "Thái Dương",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    url: "/",
    images: [
      {
        url: "/phong-khach.webp",
        width: 1920,
        height: 1080,
        alt: "Không gian phòng khách lát gạch cao cấp — Thái Dương",
      },
    ],
  },
};

// Entity data mirrors what is visible on-page (footer NAP + navbar opening
// hours). Do not add fields (geo, extra hours…) that the page doesn't show.
const storeJsonLd = {
  "@context": "https://schema.org",
  "@type": "HardwareStore",
  "@id": `${BASE_URL}/#store`,
  name: "Thái Dương — Gạch ốp lát, Thiết bị vệ sinh & Vật liệu xây dựng",
  url: `${BASE_URL}/`,
  image: absoluteUrl("/phong-khach.webp"),
  logo: absoluteUrl("/logo.png"),
  telephone: "+84964662298",
  email: "thaiduong.ltd.co@gmail.com",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Ki ốt số 10, Đường Hoàng Xá",
    addressLocality: "Quốc Oai",
    addressRegion: "Hà Nội",
    addressCountry: "VN",
  },
  openingHours: "Mo-Su 07:00-17:00",
  priceRange: "₫₫",
  sameAs: [STORE.facebook],
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Thái Dương",
  url: `${BASE_URL}/`,
  inLanguage: "vi",
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${BASE_URL}/list?name={search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  },
};

const HomePage = async () => {
  const rails = await getHomepageRailsData();

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(storeJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />
      <h1 className="sr-only">
        Thái Dương — Gạch ốp lát, thiết bị vệ sinh & vật liệu xây dựng tại Quốc
        Oai, Hà Nội
      </h1>
      <HeroCarousel />
      <CategoryDepartmentCards />
      <Container className="pb-4">
        {rails.map((rail) => (
          <ProductRail
            key={rail.id}
            title={rail.title}
            viewAllHref={rail.href}
            products={rail.products}
          />
        ))}
      </Container>
      <TrustBar />
    </div>
  );
};

export default HomePage;
