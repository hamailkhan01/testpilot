"use client";

import { useState } from "react";
import { activeBug, money, totals, useShop } from "@/lib/shop";

export default function Checkout() {
  const { state, ready, update } = useShop();
  const [order, setOrder] = useState<string | null>(null);
  const t = totals(state, activeBug());
  if (order) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Order confirmed</h1>
        <p className="mt-2">
          Order number <span data-testid="order-number">{order}</span>
        </p>
      </div>
    );
  }
  if (ready && !state.user) return <p>Please log in first</p>;
  return (
    <div>
      <h1 className="text-2xl font-bold">Checkout</h1>
      <p className="mt-2">
        You pay <span data-testid="checkout-total">{money(t.total)}</span>
      </p>
      <button
        className="mt-4 rounded bg-emerald-600 px-4 py-2 font-semibold text-white"
        onClick={() => {
          setOrder(`DS-${Math.floor(1000 + Math.random() * 9000)}`);
          update((s) => ({ ...s, cart: {}, code: null }));
        }}
      >
        Place order
      </button>
    </div>
  );
}
