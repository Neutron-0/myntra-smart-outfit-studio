import type { Metadata } from "next";
import { Assistant, Geist_Mono } from "next/font/google";
import { AiStylistModal } from "@/components/AiStylistModal";
import { AuthModal } from "@/components/AuthModal";
import { CartDrawer } from "@/components/CartDrawer";
import { FitProfileModal } from "@/components/FitProfileModal";
import { Footer } from "@/components/Footer";
import { MotionProvider } from "@/components/motion/MotionPrimitives";
import { Navbar } from "@/components/Navbar";
import { WishlistDrawer } from "@/components/WishlistDrawer";
import { StoreProvider } from "@/context/StoreContext";
import "./globals.css";

const assistant = Assistant({
  variable: "--font-assistant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Myntra Studio — Smart Outfit Builder & Size-Confidence Storefront",
  description:
    "Curated fashion lookbooks, evidence-weighted size confidence, and closed-loop store insights.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${assistant.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <link rel="preconnect" href="https://images.unsplash.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
      </head>
      <body className="min-h-full flex flex-col bg-white text-[#282C3F]">
        <MotionProvider>
          <StoreProvider>
            <Navbar />
            <main className="flex-1 pb-16 xl:pb-0">{children}</main>
            <Footer />
            <AuthModal />
            <WishlistDrawer />
            <CartDrawer />
            <FitProfileModal />
            <AiStylistModal />
          </StoreProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
