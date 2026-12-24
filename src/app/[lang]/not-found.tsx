import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto grid min-h-svh max-w-[1680px] place-items-center px-5 pt-24 text-center md:px-10">
      <div>
        <p className="eyebrow text-muted">Error 404</p>
        <p className="mt-6 font-serif text-[clamp(7rem,26vw,22rem)] leading-[0.78] tracking-[-0.04em]">Lost.</p>
        <p className="mx-auto mt-8 max-w-sm text-[15px] leading-relaxed text-muted">
          This page has left the collection. Perhaps it was only ever a sample.
        </p>
        <Link href="/collections" className="btn btn-solid mt-10">
          Return to the collection
        </Link>
      </div>
    </div>
  );
}
