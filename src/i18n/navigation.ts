"use client";

import { usePathname as useRoutePathname } from "next/navigation";
import { locales } from "./config";

const LANGUAGE_SEGMENT = new RegExp(`^/(${locales.join("|")})(?=/|$)`);

/**
 * The path as the shopper sees it in the address bar: "/collections", never "/am/collections".
 * The proxy rewrites each address to its language folder, so a page prerendered on the server
 * reads the rewritten path while the browser reads its own; dropping the segment makes both agree.
 */
export function usePathname() {
  return useRoutePathname().replace(LANGUAGE_SEGMENT, "") || "/";
}
