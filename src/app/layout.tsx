import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import NextTopLoader from "nextjs-toploader";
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

export const metadata: Metadata = {
  title: "Thái Dương - Gạch ốp lát, thiết bị vệ sinh & vật liệu xây dựng",
  description:
    "Chuyên cung cấp gạch ốp lát, thiết bị vệ sinh và vật liệu xây dựng cao cấp",
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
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
