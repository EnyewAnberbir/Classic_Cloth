import type { Metadata } from "next";
import { Instrument_Serif, Inter_Tight } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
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
        {/* Skip the intro on repeat visits before the page paints. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem("enex-intro"))document.documentElement.classList.add("intro-seen")}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen overflow-x-clip bg-paper text-ink">
        <MotionProvider>
          <Settings>
            <Preloader />
            <SmoothScroll />
            <ScrollProgress />
            <Cursor />
            <Header />
            <main>{children}</main>
            <Footer />
            <CartDrawer />
          </Settings>
        </MotionProvider>
      </body>
    </html>
  );
}
