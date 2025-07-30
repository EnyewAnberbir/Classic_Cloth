import type { Metadata } from "next";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout" };

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-[1680px] px-5 pt-32 md:px-10 md:pt-40">
      <CheckoutForm />
    </div>
  );
}
