import type { Metadata } from "next";
import Script from "next/script";
import { Suspense } from "react";
import { Instrument_Serif, Inter_Tight, Noto_Sans_Ethiopic, Noto_Serif_Ethiopic } from "next/font/google";
import "../globals.css";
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
import { locales } from "@/i18n/config";
import { I18nProvider } from "@/i18n/client";
import { getLocale, getMessages, localizeSettings } from "@/i18n/server";

const serif = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});
const sans = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"] });
// Amharic: neither face above has Ethiopic letters, so these follow them in the font stacks
// (globals.css). Not preloaded: the browser fetches them only once Ethiopic text appears.
const ethiopicSerif = Noto_Serif_Ethiopic({ variable: "--font-ethiopic-serif", subsets: ["ethiopic"], preload: false });
const ethiopicSans = Noto_Sans_Ethiopic({ variable: "--font-ethiopic-sans", subsets: ["ethiopic"], preload: false });
const fonts = [serif, sans, ethiopicSerif, ethiopicSans].map((font) => font.variable).join(" ");

/** Both languages are prerendered; the proxy serves one by the shopper's cookie. */
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { seo, brand } = localizeSettings(await getSettings(), await getLocale());
  return {
    title: { default: seo.title, template: `%s · ${brand.name}` },
    description: seo.description,
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${fonts} antialiased`} suppressHydrationWarning>
      <head>
        {/* Skip the intro on repeat visits before the page paints. next/script puts it in the
            server HTML, so React never renders a <script> element itself (which it warns about). */}
        <Script id="intro-seen" strategy="beforeInteractive">
          {`try{if(sessionStorage.getItem("ethio-classic-intro"))document.documentElement.classList.add("intro-seen")}catch(e){}`}
        </Script>
      </head>
      <body className="flex min-h-svh flex-col overflow-x-clip bg-paper text-ink">
        <I18nProvider locale={locale} messages={getMessages(locale)}>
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
        </I18nProvider>
      </body>
    </html>
  );
}
