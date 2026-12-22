import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AiStylistModal } from "@/components/AiStylistModal";
import { AuthModal } from "@/components/AuthModal";
import { CartDrawer } from "@/components/CartDrawer";
import { FitProfileModal } from "@/components/FitProfileModal";
import { MotionProvider } from "@/components/motion/MotionPrimitives";
import { Navbar } from "@/components/Navbar";
import { WishlistDrawer } from "@/components/WishlistDrawer";
import { StoreProvider } from "@/context/StoreContext";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-[#282C3F]">
        <MotionProvider>
          <StoreProvider>
            <Navbar />
            <main className="flex-1 pb-16 xl:pb-0">{children}</main>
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
