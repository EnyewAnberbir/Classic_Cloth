"use client";

import { useSettings } from "./settings-provider";

/** The store's name as set in the dashboard (Content → Brand). Usable inside server components. */
export function BrandName() {
  return <>{useSettings().brand.name}</>;
}
