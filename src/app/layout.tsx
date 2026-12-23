import type { Metadata } from "next";
import Script from "next/script";
import { Suspense } from "react";
import { Instrument_Serif, Inter_Tight } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { BagDrop } from "@/components/cart/bag-drop";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { Cursor } from "@/components/motion/cursor";
import { ScrollProgress } from "@/components/motion/scroll-progress";
import { Preloader } from "@/components/motion/preloader";
import { MotionProvider } from "@/components/motion/motion-provider";
import { Settings } from "@/components/settings/settings";
import { getSettings } from "@/lib/catalog";

const serif = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});
const sans = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const { seo, brand } = await getSettings();
  return {
    title: { default: seo.title, template: `%s · ${brand.name}` },
    description: seo.description,
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} antialiased`} suppressHydrationWarning>
      <head>
        {/* Skip the intro on repeat visits before the page paints. next/script puts it in the
            server HTML, so React never renders a <script> element itself (which it warns about). */}
        <Script id="intro-seen" strategy="beforeInteractive">
          {`try{if(sessionStorage.getItem("ethio-classic-intro"))document.documentElement.classList.add("intro-seen")}catch(e){}`}
        </Script>
      </head>
      <body className="flex min-h-svh flex-col overflow-x-clip bg-paper text-ink">
        <MotionProvider>
          <Settings>
            {/* These read the current path (usePathname). On routes with dynamic params that is only
                known per request, so each sits in its own Suspense boundary and streams in at once. */}
            <Suspense fallback={null}>
              <Preloader />
            </Suspense>
            <Suspense fallback={null}>
              <SmoothScroll />
            </Suspense>
            <ScrollProgress />
            <Suspense fallback={null}>
              <Cursor />
            </Suspense>
            <Suspense fallback={null}>
              <Header />
            </Suspense>
            {/* Grows to fill short pages, so the footer rests at the bottom of the window. */}
            <main className="flex-1">{children}</main>
            <Suspense fallback={null}>
              <Footer />
            </Suspense>
            <CartDrawer />
            <BagDrop />
          </Settings>
        </MotionProvider>
      </body>
    </html>
  );
}
