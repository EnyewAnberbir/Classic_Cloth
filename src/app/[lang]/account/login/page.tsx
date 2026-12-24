import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { getSettings } from "@/lib/catalog";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AuthForm } from "./auth-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  const { login_page: copy, brand } = await getSettings();
  return (
    <div className="mx-auto grid min-h-svh max-w-[1680px] gap-12 px-5 pt-28 md:grid-cols-2 md:px-10 md:pt-32">
      <div className="relative hidden bg-mist md:block">
        {copy.image && (
          <Image
            src={copy.image}
            alt=""
            fill
            sizes="50vw"
            loading="eager"
            className="photo object-contain object-bottom pt-10"
          />
        )}
        <p className="eyebrow absolute left-6 top-6 text-muted">{brand.name} client account</p>
      </div>
      <div className="flex flex-col justify-center pb-16 md:px-10 lg:px-20">
        <p className="eyebrow text-muted">{copy.eyebrow}</p>
        <h1 className="mt-4 font-serif text-[clamp(3.2rem,6vw,5.5rem)] leading-[0.9] tracking-[-0.02em]">
          {copy.title} {copy.title_emphasis && <em>{copy.title_emphasis}</em>}
        </h1>
        <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-muted">{copy.intro}</p>
        {/* AuthForm reads ?next= (where to go after signing in). */}
        <Suspense fallback={<div className="mt-12 h-80 max-w-md animate-pulse bg-mist" />}>
          <AuthForm configured={isSupabaseConfigured} />
        </Suspense>
      </div>
    </div>
  );
}
