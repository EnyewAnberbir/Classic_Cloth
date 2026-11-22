import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin";
import { PageHeader } from "../_components/ui";
import { MediaLibrary } from "./media-library";

export const metadata: Metadata = { title: "Media" };

export default async function MediaPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader eyebrow="CMS" title="Media" />
      <p className="mb-6 max-w-2xl text-[13px] text-muted">
        Images uploaded to Supabase Storage (bucket “media”). Copy a URL into any image field, or upload straight from a product or look.
        The original photography in /public/showroom stays where it is.
      </p>
      <MediaLibrary />
    </>
  );
}
