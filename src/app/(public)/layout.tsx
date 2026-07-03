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
      {children}
      <Footer />
    </WixClientContextProvider>
  );
}
