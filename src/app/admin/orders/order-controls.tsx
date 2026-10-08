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
      <Field label="Status">
        <select className="a-input" value={s} onChange={(e) => setS(e.target.value as OrderStatus)}>
          {ORDER_STATUSES.map((x) => (
            <option key={x} value={x}>
              {x}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Internal notes" hint="Tracking numbers, gift notes, anything the team should know. Not shown to the customer.">
        <textarea className="a-input" value={n} onChange={(e) => setN(e.target.value)} />
      </Field>
      <button className="a-btn a-btn-solid" disabled={pending}>
        {pending ? "Saving…" : "Update order"}
      </button>
      <Status status={result} />
    </form>
  );
}
