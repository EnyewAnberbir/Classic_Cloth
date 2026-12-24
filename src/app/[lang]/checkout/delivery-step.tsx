"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { money } from "@/lib/format";
import { useSettings } from "@/components/settings/settings-provider";
import type { DeliveryMode } from "./actions";
import type { LatLng } from "./location-map";

const EASE = [0.16, 1, 0.3, 1] as const;

// Leaflet touches `window`: load the map in the browser only, and only when it is needed.
const LocationMap = dynamic(() => import("./location-map").then((m) => m.LocationMap), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-mist" />,
});

export type DeliveryState = {
  mode: DeliveryMode;
  area: string;
  city: string;
  details: string;
  phone: string;
  lat?: number;
  lng?: number;
};

export const initialDelivery: DeliveryState = { mode: "delivery", area: "", city: "", details: "", phone: "" };

export type Account = { email: string; name: string } | null;

const ET_PHONE = /^(?:\+?251|0)?(9|7)\d{8}$/;

/** Returns an error to show, or null when the step is complete. */
export function validateDelivery(d: DeliveryState, account: Account, contact: { email: string; name: string }) {
  if (!account) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) return "Enter a valid email.";
    if (!contact.name.trim()) return "Enter your full name.";
  }
  if (d.mode === "delivery") {
    if (d.lat === undefined) return "Set the delivery location: use your current location, search, or tap the map.";
    if (!d.area.trim() || !d.city.trim()) return "Fill in the area and the city.";
  }
  if (!ET_PHONE.test(d.phone.replace(/[\s-]/g, ""))) return "Enter a phone number we can call, e.g. 09 12 34 56 78.";
  return null;
}

/* ───────────────────────── geocoding (OpenStreetMap) ───────────────────────── */

type Place = { area: string; city: string; road: string; label: string };

type NominatimAddress = Record<string, string | undefined>;

function toPlace(a: NominatimAddress, label: string): Place {
  const local = a.neighbourhood || a.quarter || a.suburb || a.hamlet || a.village || "";
  const district = a.city_district || a.suburb || a.county || "";
  const area = [...new Set([local, district].filter(Boolean))].join(", ");
  const city = a.city || a.town || a.municipality || a.state || "";
  const road = [a.house_number, a.road].filter(Boolean).join(" ");
  return { area, city, road, label };
}

async function reverseGeocode({ lat, lng }: LatLng, signal: AbortSignal): Promise<Place | null> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=en&lat=${lat}&lon=${lng}`;
  const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) return null;
  const json = await res.json();
  return json?.address ? toPlace(json.address, json.display_name ?? "") : null;
}

type Hit = LatLng & { place: Place };

async function searchPlaces(q: string, signal: AbortSignal): Promise<Hit[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&countrycodes=et&accept-language=en&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) return [];
  const json = (await res.json()) as { lat: string; lon: string; display_name: string; address?: NominatimAddress }[];
  return json.map((r) => ({ lat: Number(r.lat), lng: Number(r.lon), place: toPlace(r.address ?? {}, r.display_name) }));
}

/* ───────────────────────── component ───────────────────────── */

type Locate = "idle" | "locating" | "denied" | "unavailable";

export function DeliveryStep({
  value,
  onChange,
  account,
  contact,
  onContact,
  shippingFor,
}: {
  value: DeliveryState;
  onChange: (patch: Partial<DeliveryState>) => void;
  account: Account | undefined;
  contact: { email: string; name: string };
  onContact: (c: { email: string; name: string }) => void;
  /** What delivery costs for this bag, in santim (pickup is free). */
  shippingFor: number;
}) {
  const { store } = useSettings();
  const [locate, setLocate] = useState<Locate>("idle");
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [looking, setLooking] = useState(false);
  const [pinned, setPinned] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const lookup = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const position = value.lat !== undefined && value.lng !== undefined ? { lat: value.lat, lng: value.lng } : null;

  useEffect(
    () => () => {
      lookup.current?.abort();
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  /** Moves the pin, then fills the area and city from what is there (debounced, one request at a time). */
  const pinAt = (p: LatLng, known?: Place) => {
    onChange({ lat: p.lat, lng: p.lng });
    if (timer.current) clearTimeout(timer.current);
    lookup.current?.abort();
    if (known) {
      apply(known);
      return;
    }
    setLooking(true);
    timer.current = setTimeout(async () => {
      const ctrl = new AbortController();
      lookup.current = ctrl;
      try {
        const place = await reverseGeocode(p, ctrl.signal);
        if (place) apply(place);
        else setPinned("A pinned location");
      } catch {
        if (!ctrl.signal.aborted) setPinned("A pinned location");
      } finally {
        if (!ctrl.signal.aborted) setLooking(false);
      }
    }, 450);
  };

  const apply = (place: Place) => {
    setLooking(false);
    setPinned([place.area, place.city].filter(Boolean).join(", ") || place.label.split(",").slice(0, 2).join(","));
    onChange({
      area: place.area || value.area,
      city: place.city || value.city || "Addis Ababa",
      // Suggest the street, but never overwrite what the customer wrote.
      ...(place.road && !value.details.trim() ? { details: place.road } : {}),
    });
  };

  const useCurrentLocation = () => {
    if (!("geolocation" in navigator)) return setLocate("unavailable");
    setLocate("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocate("idle");
        setAccuracy(pos.coords.accuracy);
        pinAt({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      (err) => setLocate(err.code === err.PERMISSION_DENIED ? "denied" : "unavailable"),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  };

  const search = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q.length < 3) return;
    lookup.current?.abort();
    const ctrl = new AbortController();
    lookup.current = ctrl;
    setSearching(true);
    try {
      setHits(await searchPlaces(q, ctrl.signal));
    } catch {
      if (!ctrl.signal.aborted) setHits([]);
    } finally {
      if (!ctrl.signal.aborted) setSearching(false);
    }
  };

  const input = (key: "area" | "city" | "details" | "phone", label: string, opts: { type?: string; auto?: string; hint?: string } = {}) => (
    <label className="field">
      <input
        type={opts.type ?? "text"}
        value={value[key]}
        onChange={(e) => onChange({ [key]: key === "phone" ? e.target.value.replace(/[^\d+\s-]/g, "").slice(0, 16) : e.target.value })}
        placeholder=" "
        autoComplete={opts.auto}
        inputMode={key === "phone" ? "tel" : undefined}
      />
      <span>{label}</span>
      {opts.hint && <em className="mt-1.5 block text-[11px] not-italic text-muted">{opts.hint}</em>}
    </label>
  );

  return (
    <div className="grid gap-9">
      {/* Who is ordering: the account, or a guest's contact details. */}
      {account === undefined ? (
        <div className="h-[58px] animate-pulse bg-mist" />
      ) : account ? (
        <div className="flex items-center gap-4 border border-line px-5 py-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink font-serif text-[17px] uppercase text-paper">
            {(account.name || account.email).slice(0, 1)}
          </span>
          <div className="min-w-0 text-[13px] leading-snug">
            <p className="truncate">{account.name || account.email}</p>
            <p className="truncate text-muted">{account.email}</p>
          </div>
          <span className="eyebrow ml-auto hidden text-muted sm:block">Ordering as you</span>
        </div>
      ) : (
        <div className="grid gap-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <label className="field">
              <input type="email" value={contact.email} onChange={(e) => onContact({ ...contact, email: e.target.value })} placeholder=" " autoComplete="email" />
              <span>Email</span>
            </label>
            <label className="field">
              <input value={contact.name} onChange={(e) => onContact({ ...contact, name: e.target.value })} placeholder=" " autoComplete="name" />
              <span>Full name</span>
            </label>
          </div>
          <p className="-mt-2 text-[13px] text-muted">
            Have an account?{" "}
            <Link href="/account/login" className="link text-ink">
              Sign in
            </Link>{" "}
            to skip this and follow the order.
          </p>
        </div>
      )}

      {/* How it reaches you. */}
      <fieldset>
        <legend className="eyebrow mb-4 text-muted">How would you like it?</legend>
        <div className="grid grid-cols-2 gap-3" role="radiogroup">
          <ModeTile
            active={value.mode === "delivery"}
            onSelect={() => onChange({ mode: "delivery" })}
            title="Home delivery"
            detail={shippingFor ? `Courier · ${money(shippingFor)}` : "Courier · complimentary"}
            icon={<TruckIcon />}
          />
          <ModeTile
            active={value.mode === "pickup"}
            onSelect={() => onChange({ mode: "pickup" })}
            title="Buy in person"
            detail="Pick up in store · free"
            icon={<StoreIcon />}
          />
        </div>
      </fieldset>

      <AnimatePresence mode="wait" initial={false}>
        {value.mode === "delivery" ? (
          <motion.div
            key="delivery"
            className="grid gap-6"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={useCurrentLocation}
                disabled={locate === "locating"}
                className="btn btn-outline group shrink-0 gap-3 px-5 disabled:cursor-wait"
              >
                <LocateIcon spinning={locate === "locating"} />
                {locate === "locating" ? "Finding you…" : position ? "Use my current location again" : "Use my current location"}
              </button>
              <div className="relative w-full min-w-0 sm:flex-1" role="search">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && search(e)}
                  placeholder="Or search a place, e.g. Bole Medhanialem"
                  aria-label="Search a place"
                  className="h-[46px] w-full border border-line bg-transparent pl-4 pr-11 text-[13px] outline-none transition-colors placeholder:text-muted focus:border-ink"
                />
                <button type="button" onClick={search} aria-label="Search" className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-ink">
                  {searching ? <Spinner /> : <SearchIcon />}
                </button>
              </div>
            </div>

            <AnimatePresence>
              {(locate === "denied" || locate === "unavailable") && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="-mt-2 overflow-hidden text-[13px] text-muted"
                  role="status"
                >
                  {locate === "denied"
                    ? "Location is blocked for this site. Allow it from the address bar, or search and tap the map instead."
                    : "We could not get your location. Search a place, or tap the map where we should deliver."}
                </motion.p>
              )}
            </AnimatePresence>

            {/* The map: the pin is the destination. */}
            <div className="relative">
              <motion.div
                className="relative h-72 overflow-hidden border border-line bg-mist md:h-80"
                initial={{ clipPath: "inset(0 0 100% 0)" }}
                animate={{ clipPath: "inset(0 0 0% 0)" }}
                transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
              >
                <LocationMap
                  position={position}
                  accuracy={accuracy}
                  onPick={(p) => {
                    setAccuracy(null);
                    setHits(null);
                    pinAt(p);
                  }}
                />
                {!position && (
                  <div className="pointer-events-none absolute inset-x-0 top-4 z-[500] flex justify-center">
                    <span className="eyebrow bg-paper/90 px-4 py-2 text-muted backdrop-blur">Tap the map to drop the pin</span>
                  </div>
                )}
              </motion.div>

              {/* Search results, over the map. */}
              <AnimatePresence>
                {hits && (
                  <motion.ul
                    className="absolute inset-x-0 top-0 z-[600] max-h-64 overflow-auto border border-line bg-paper shadow-[0_18px_40px_-18px_rgb(11_11_11/0.3)]"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25, ease: EASE }}
                    data-lenis-prevent
                  >
                    {hits.length === 0 ? (
                      <li className="px-5 py-4 text-[13px] text-muted">No place found in Ethiopia. Try another name.</li>
                    ) : (
                      hits.map((h, i) => (
                        <li key={i}>
                          <button
                            type="button"
                            className="block w-full px-5 py-3 text-left text-[13px] transition-colors hover:bg-mist"
                            onClick={() => {
                              setHits(null);
                              setAccuracy(null);
                              pinAt(h, h.place);
                            }}
                          >
                            <span className="block truncate">{[h.place.area, h.place.city].filter(Boolean).join(", ") || h.place.label.split(",")[0]}</span>
                            <span className="block truncate text-[11px] text-muted">{h.place.label}</span>
                          </button>
                        </li>
                      ))
                    )}
                    <li className="border-t border-line">
                      <button type="button" onClick={() => setHits(null)} className="eyebrow w-full px-5 py-3 text-left text-muted hover:text-ink">
                        Close
                      </button>
                    </li>
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>

            {/* What the pin says. */}
            <AnimatePresence mode="wait" initial={false}>
              {position && (
                <motion.div
                  key={looking ? "looking" : pinned ?? "pinned"}
                  className="-mt-2 flex items-center gap-3 text-[13px]"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  transition={{ duration: 0.3, ease: EASE }}
                  role="status"
                >
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ink/40" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-ink" />
                  </span>
                  {looking ? <span className="text-muted">Reading the address…</span> : <span>Delivering to {pinned ?? "the pinned location"}</span>}
                  <span className="ml-auto hidden text-[11px] text-muted sm:block">Drag the pin to the exact door</span>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="grid gap-6 sm:grid-cols-2">
              {input("area", "Area / sub-city", { auto: "address-level3" })}
              {input("city", "City", { auto: "address-level2" })}
            </div>
            {input("details", "Destination details", { auto: "street-address", hint: "House number, building, floor, a landmark the courier can find." })}
            {input("phone", "Phone for the courier", { type: "tel", auto: "tel" })}
          </motion.div>
        ) : (
          <motion.div
            key="pickup"
            className="grid gap-6"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            <div className="relative overflow-hidden border border-line">
              <div className="flex items-start gap-5 p-6">
                <motion.span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink text-paper"
                  initial={{ scale: 0.6, rotate: -12 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ duration: 0.7, ease: EASE }}
                >
                  <StoreIcon />
                </motion.span>
                <div className="min-w-0">
                  <p className="eyebrow text-muted">Collect it from</p>
                  <p className="mt-2 font-serif text-3xl leading-none">{store.pickup_name}</p>
                  <p className="mt-3 text-[14px]">{store.pickup_address}</p>
                  <p className="mt-1 text-[13px] text-muted">{store.pickup_hours}</p>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${store.pickup_name}, ${store.pickup_address}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="eyebrow link mt-5 inline-block"
                  >
                    Open in maps ↗
                  </a>
                </div>
              </div>
              <p className="border-t border-line bg-mist px-6 py-4 text-[13px] leading-relaxed text-muted">{store.pickup_note}</p>
            </div>
            {input("phone", "Phone, to tell you it is ready", { type: "tel", auto: "tel" })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────────────────────── pieces ───────────────────────── */

function ModeTile({ active, onSelect, title, detail, icon }: { active: boolean; onSelect: () => void; title: string; detail: string; icon: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onSelect}
      className={`relative flex flex-col items-start gap-5 border p-5 text-left transition-colors duration-500 ${active ? "border-ink" : "border-line hover:border-ink/40"}`}
    >
      {active && <motion.span layoutId="mode-fill" className="absolute inset-0 bg-ink" transition={{ duration: 0.55, ease: EASE }} />}
      <span className={`relative transition-colors duration-500 ${active ? "text-paper" : "text-ink"}`}>{icon}</span>
      <span className="relative">
        <span className={`block text-[14px] transition-colors duration-500 ${active ? "text-paper" : "text-ink"}`}>{title}</span>
        <span className={`mt-1 block text-[12px] transition-colors duration-500 ${active ? "text-paper/70" : "text-muted"}`}>{detail}</span>
      </span>
      <span
        aria-hidden
        className={`absolute right-4 top-4 flex h-4 w-4 items-center justify-center rounded-full border transition-colors duration-500 ${active ? "border-paper" : "border-ink/30"}`}
      >
        <AnimatePresence>
          {active && <motion.span className="h-2 w-2 rounded-full bg-paper" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} />}
        </AnimatePresence>
      </span>
    </button>
  );
}

function TruckIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <path d="M2 6h11v10H2zM13 9h4.5L21 12.5V16h-8z" strokeLinejoin="round" />
      <circle cx="6.5" cy="17.5" r="1.8" fill="var(--color-paper, #fff)" />
      <circle cx="17" cy="17.5" r="1.8" fill="var(--color-paper, #fff)" />
    </svg>
  );
}

function StoreIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <path d="M3 9.5 4.5 4h15L21 9.5M3 9.5h18M3 9.5c0 1.4 1.1 2.5 2.5 2.5S8 10.9 8 9.5c0 1.4 1.1 2.5 2.5 2.5S13 10.9 13 9.5c0 1.4 1.1 2.5 2.5 2.5S18 10.9 18 9.5M5 12v8h14v-8M10 20v-5h4v5" strokeLinejoin="round" />
    </svg>
  );
}

function LocateIcon({ spinning }: { spinning: boolean }) {
  return (
    <motion.svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden
      animate={spinning ? { rotate: 360 } : { rotate: 0 }}
      transition={spinning ? { duration: 1.4, repeat: Infinity, ease: "linear" } : { duration: 0.3 }}
    >
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" strokeLinecap="round" />
    </motion.svg>
  );
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" strokeLinecap="round" />
    </svg>
  );
}

function Spinner() {
  return <span aria-hidden className="block h-4 w-4 animate-spin rounded-full border border-ink/20 border-t-ink" />;
}
