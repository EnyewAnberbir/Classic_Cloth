import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { LOCALE_COOKIE, defaultLocale, hasLocale, locales, type Locale } from "@/i18n/config";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/config";

/** Pages only a signed-in customer may open; others are sent to sign in, then back. */
const SIGNED_IN_ONLY = ["/checkout"];
/** Pages that read the Supabase session, whose cookie is kept fresh here. */
const SESSION_PAGES = ["/account", "/checkout", "/auth", "/admin"];

const LANGUAGE_SEGMENT = new RegExp(`^/(${locales.join("|")})(?=/|$)`);
const ONE_YEAR = 60 * 60 * 24 * 365;

const under = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

/** The dashboard is written in English; the store is in the language the shopper chose. */
function localeFor(request: NextRequest): Locale {
  if (under(request.nextUrl.pathname, "/admin")) return "en";
  const chosen = request.cookies.get(LOCALE_COOKIE)?.value;
  return hasLocale(chosen) ? chosen : defaultLocale;
}

/**
 * Serves each page in the shopper's language, keeps the Supabase session cookie fresh on pages
 * that use it, and guards checkout.
 *
 * Every page lives under app/[lang]. Addresses stay plain (/collections): the page is rewritten
 * to /en/collections or /am/collections by the `locale` cookie that the switch in the header sets.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // A link with the language in it (/am/collections): remember that language, show the plain address.
  const named = pathname.match(LANGUAGE_SEGMENT);
  if (named) {
    const plain = request.nextUrl.clone();
    plain.pathname = pathname.slice(named[0].length) || "/";
    const redirect = NextResponse.redirect(plain);
    redirect.cookies.set(LOCALE_COOKIE, named[1], { path: "/", maxAge: ONE_YEAR, sameSite: "lax" });
    return redirect;
  }

  // Route handlers (the sign-in callback) sit outside the language folders.
  const target = under(pathname, "/auth") ? null : request.nextUrl.clone();
  if (target) target.pathname = `/${localeFor(request)}${pathname === "/" ? "" : pathname}`;
  const pass = () => (target ? NextResponse.rewrite(target, { request }) : NextResponse.next({ request }));

  let response = pass();
  if (!isSupabaseConfigured || !SESSION_PAGES.some((page) => under(pathname, page))) return response;

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = pass();
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  // Verifies the session token here (refreshing it once expired) instead of asking the
  // auth server on every request: pages, and "Pay" at checkout, no longer wait on it.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  if (!user && SIGNED_IN_ONLY.some((page) => under(pathname, page))) {
    const login = request.nextUrl.clone();
    login.pathname = "/account/login";
    login.search = `?next=${encodeURIComponent(pathname + search)}`;
    const redirect = NextResponse.redirect(login);
    // Keep any refreshed session cookies on the redirect.
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }
  return response;
}

export const config = {
  // Every page; not Next's own files (/_next, /__nextjs…) or files with an extension
  // (images in public/, the favicon).
  matcher: ["/((?!_|.*\\.\\w+$).*)"],
};
