"use client";

import { useFormStatus } from "react-dom";
import { signOut } from "./actions";

/** Signs out, and says so while the request is on its way. */
export function SignOutButton({ className, role }: { className: string; role?: "menuitem" }) {
  return (
    <form action={signOut}>
      <Submit className={className} role={role} />
    </form>
  );
}

function Submit({ className, role }: { className: string; role?: "menuitem" }) {
  const { pending } = useFormStatus();
  return (
    <button role={role} className={`${className} disabled:cursor-wait disabled:opacity-60`} disabled={pending} aria-busy={pending}>
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
