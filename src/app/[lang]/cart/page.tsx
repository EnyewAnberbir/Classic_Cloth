import type { Metadata } from "next";
import { CartView } from "./cart-view";

export const metadata: Metadata = { title: "Your bag" };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-[1680px] px-5 pt-32 md:px-10 md:pt-40">
      <CartView />
    </div>
  );
}
