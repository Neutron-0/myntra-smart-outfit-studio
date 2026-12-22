import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AiStylistModal } from "@/components/AiStylistModal";
import { CartDrawer } from "@/components/CartDrawer";
import { FitProfileModal } from "@/components/FitProfileModal";
import { Navbar } from "@/components/Navbar";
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
    "Mix-and-match lookbook, smart size & fit confidence advisor, and closed-loop store insights.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-[#282C3F]">
        <StoreProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <CartDrawer />
          <FitProfileModal />
          <AiStylistModal />
        </StoreProvider>
      </body>
    </html>
  );
}
