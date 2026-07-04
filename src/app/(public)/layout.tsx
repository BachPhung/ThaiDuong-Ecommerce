import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { WixClientContextProvider } from "@/context/wixContext";

export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <WixClientContextProvider>
      <Navbar />
      {/* Reserve at least a viewport of height so the footer never jumps up
          into the empty gap during a client-side route transition. */}
      <main className="min-h-screen">{children}</main>
      <Footer />
    </WixClientContextProvider>
  );
}
