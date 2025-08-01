import { Suspense } from "react";
import { OrderConfirmed } from "./order-confirmed";

export default function SuccessPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 pb-16 pt-40 text-center md:pt-48">
      <Suspense fallback={null}>
        <OrderConfirmed />
      </Suspense>
    </div>
  );
}
