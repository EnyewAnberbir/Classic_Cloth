import type { Metadata } from "next";
import { Suspense } from "react";
import { getLooks, getRooms, getSettings } from "@/lib/catalog";
import { Showroom } from "@/components/showroom/showroom";

export async function generateMetadata(): Promise<Metadata> {
  const { showroom_page } = await getSettings();
  return { title: showroom_page.title, description: showroom_page.description };
}

// Not async: the shell prerenders, and the room is chosen inside the boundary.
export default function ShowroomPage({ searchParams }: PageProps<"/[lang]/showroom">) {
  return (
    <Suspense fallback={<div className="h-svh min-h-[640px] bg-paper" />}>
      <Room searchParams={searchParams} />
    </Suspense>
  );
}

async function Room({ searchParams }: { searchParams: PageProps<"/[lang]/showroom">["searchParams"] }) {
  const [{ collection }, looks, allRooms] = await Promise.all([searchParams, getLooks(), getRooms()]);
  // Only rooms with looks in them are shown.
  const rooms = allRooms.filter((r) => looks.some((l) => l.category === r.slug));
  const initial = rooms.find((c) => c.slug === collection)?.slug ?? rooms[0]?.slug ?? "men";
  return <Showroom looks={looks} rooms={rooms} initial={initial} />;
}
