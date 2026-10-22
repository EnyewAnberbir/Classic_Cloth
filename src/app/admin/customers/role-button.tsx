"use client";

import { Status, useAction } from "../_components/client";
import { setRole } from "./actions";

export function RoleButton({ userId, role, self }: { userId: string; role: string; self: boolean }) {
  const { pending, status, run } = useAction();
  if (self) return <span className="text-[12px] text-muted">You</span>;
  const next = role === "admin" ? "customer" : "admin";
  return (
    <span className="flex items-center justify-end gap-2">
      <Status status={status?.kind === "error" ? status : null} />
      <button
        type="button"
        className="a-btn a-btn-ghost"
        disabled={pending}
        onClick={() => {
          const text = next === "admin" ? "Give this person full access to the admin dashboard?" : "Remove this person's admin access?";
          if (window.confirm(text)) run(() => setRole(userId, next));
        }}
      >
        {next === "admin" ? "Make admin" : "Remove admin"}
      </button>
    </span>
  );
}
