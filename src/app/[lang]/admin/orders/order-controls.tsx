"use client";

import { useState } from "react";
import { Status, useAction } from "../_components/client";
import { Field } from "../_components/ui";
import { updateOrder } from "./actions";
import { ORDER_STATUSES, type OrderStatus } from "./statuses";

export function OrderControls({ id, status, notes }: { id: string; status: OrderStatus; notes: string }) {
  const { pending, status: result, run } = useAction();
  const [s, setS] = useState(status);
  const [n, setN] = useState(notes);
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => updateOrder(id, { status: s, notes: n }));
      }}
    >
      <Field label="Internal notes" hint="Courier name, tracking, gift notes, anything the team should know. Not shown to the customer.">
        <textarea className="a-input" value={n} onChange={(e) => setN(e.target.value)} />
      </Field>
      {/* The steps above are the usual way; this is for corrections. */}
      <details className="group text-[13px]">
        <summary className="cursor-pointer list-none text-muted hover:text-ink">
          <span className="inline-block transition-transform group-open:rotate-90">›</span> Set the status by hand
        </summary>
        <Field label="Status" className="mt-3">
          <select className="a-input" value={s} onChange={(e) => setS(e.target.value as OrderStatus)}>
            {ORDER_STATUSES.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
        </Field>
      </details>
      <button className="a-btn a-btn-ghost" disabled={pending}>
        {pending ? "Saving…" : "Save notes"}
      </button>
      <Status status={result} />
    </form>
  );
}
