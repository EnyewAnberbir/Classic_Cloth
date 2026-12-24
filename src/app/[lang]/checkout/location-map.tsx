"use client";

import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap, Marker } from "leaflet";
import { useEffect, useRef } from "react";

export type LatLng = { lat: number; lng: number };

/** Addis Ababa, shown before the customer shares a location. */
export const ADDIS: LatLng = { lat: 9.0108, lng: 38.7613 };

const PIN = `
  <span class="relative block h-14 w-10 -translate-y-1">
    <span class="absolute bottom-0 left-1/2 h-3 w-3 -translate-x-1/2 translate-y-1/2 rounded-full bg-ink/80 animate-[pin-pulse_2s_ease-out_infinite]"></span>
    <svg viewBox="0 0 40 52" class="absolute inset-x-0 top-0 h-[52px] w-10 drop-shadow-[0_6px_8px_rgb(11_11_11/0.35)]">
      <path d="M20 51C20 51 4 31 4 19a16 16 0 1 1 32 0c0 12-16 32-16 32Z" fill="#0b0b0b"/>
      <circle cx="20" cy="19" r="6" fill="#fff"/>
    </svg>
  </span>`;

/**
 * A quiet, grey map with one pin: the delivery destination. Drag the pin or tap the
 * map to move it; `onPick` reports where it was put. Leaflet loads on the client only.
 */
export function LocationMap({
  position,
  accuracy,
  onPick,
}: {
  position: LatLng | null;
  /** Radius in metres of the browser's location fix, drawn as a soft circle. */
  accuracy?: number | null;
  onPick: (p: LatLng) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const circle = useRef<import("leaflet").Circle | null>(null);
  const pick = useRef(onPick);
  useEffect(() => {
    pick.current = onPick;
  });
  // Where to put things once Leaflet has loaded.
  const latest = useRef({ position, accuracy });
  useEffect(() => {
    latest.current = { position, accuracy };
  });

  useEffect(() => {
    let disposed = false;
    import("leaflet").then((L) => {
      if (disposed || !host.current) return;
      const start = latest.current.position ?? ADDIS;
      const m = L.map(host.current, { zoomControl: false, attributionControl: true, scrollWheelZoom: false }).setView(
        [start.lat, start.lng],
        latest.current.position ? 16 : 12,
      );
      L.control.zoom({ position: "bottomright" }).addTo(m);
      // OpenStreetMap's own tiles: no key needed. Shown in greyscale to match the store (see globals.css).
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(m);
      const icon = L.divIcon({ html: PIN, className: "", iconSize: [40, 56], iconAnchor: [20, 52] });
      const mk = L.marker([start.lat, start.lng], { icon, draggable: true, keyboard: true, title: "Delivery destination" });
      mk.on("dragend", () => {
        const p = mk.getLatLng();
        pick.current({ lat: p.lat, lng: p.lng });
      });
      m.on("click", (e) => {
        mk.setLatLng(e.latlng);
        if (!m.hasLayer(mk)) mk.addTo(m);
        pick.current({ lat: e.latlng.lat, lng: e.latlng.lng });
      });
      if (latest.current.position) mk.addTo(m);
      map.current = m;
      marker.current = mk;
      // The map sits in an animated panel: measure again once it has settled.
      setTimeout(() => m.invalidateSize(), 400);
    });
    return () => {
      disposed = true;
      map.current?.remove();
      map.current = null;
      marker.current = null;
      circle.current = null;
    };
  }, []);

  // Follow the position when it changes from outside (current location, search).
  useEffect(() => {
    const m = map.current;
    const mk = marker.current;
    if (!m || !mk || !position) return;
    const here = mk.getLatLng();
    if (!m.hasLayer(mk)) mk.addTo(m);
    if (Math.abs(here.lat - position.lat) > 1e-7 || Math.abs(here.lng - position.lng) > 1e-7) mk.setLatLng([position.lat, position.lng]);
    if (!m.getBounds().pad(-0.2).contains([position.lat, position.lng]) || m.getZoom() < 15) {
      m.flyTo([position.lat, position.lng], Math.max(m.getZoom(), 16), { duration: 1.2 });
    }
  }, [position]);

  // The accuracy of the location fix.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    circle.current?.remove();
    circle.current = null;
    if (!position || !accuracy) return;
    import("leaflet").then((L) => {
      if (map.current !== m) return;
      circle.current = L.circle([position.lat, position.lng], {
        radius: Math.min(accuracy, 2000),
        color: "#0b0b0b",
        weight: 1,
        opacity: 0.25,
        fillColor: "#0b0b0b",
        fillOpacity: 0.06,
        interactive: false,
      }).addTo(m);
    });
  }, [position, accuracy]);

  return <div ref={host} className="checkout-map h-full w-full" aria-label="Map: drag the pin to the delivery door" />;
}
