import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import NextTopLoader from "nextjs-toploader";
import { BASE_URL } from "@/lib/siteConfig";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-sans",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin", "vietnamese"],
  variable: "--font-serif",
  display: "swap",
});

const SITE_TITLE =
  "Thái Dương - Gạch ốp lát, thiết bị vệ sinh & vật liệu xây dựng";
const SITE_DESCRIPTION =
  "Thái Dương — cửa hàng gạch ốp lát, thiết bị vệ sinh và vật liệu xây dựng chính hãng tại Quốc Oai, Hà Nội. Xem mẫu trực tiếp tại cửa hàng, tư vấn miễn phí.";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s — Thái Dương",
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: "Thái Dương",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/phong-khach.webp",
        width: 1920,
        height: 1080,
        alt: "Không gian phòng khách lát gạch cao cấp — Thái Dương",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
  icons: {
    icon: "/favicon.png",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi-VN">
      <body className={`${inter.variable} ${playfair.variable} font-sans`}>
        {/* Top progress bar on every route change (client-side; works on the
            Cloudflare edge where loading.tsx doesn't stream). Colour = accent.gold. */}
        <NextTopLoader color="#c4a962" height={3} showSpinner={false} shadow="0 0 8px #c4a962" />
        {children}
      </body>
    </html>
  );
}
