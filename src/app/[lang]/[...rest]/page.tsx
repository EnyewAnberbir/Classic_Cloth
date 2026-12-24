import { notFound } from "next/navigation";

/** Any address that matches no page shows the store's own 404 (not-found.tsx beside the layout). */
export default function UnknownPage() {
  notFound();
}
