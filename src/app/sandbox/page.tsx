"use client";

import { useState } from "react";
import { PRODUCTS, money, useShop } from "@/lib/shop";

export default function Products() {
  const { state, update } = useShop();
  const [added, setAdded] = useState("");
  return (
    <div>
      {state.user && <p className="mb-3 rounded bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Welcome back, {state.user}</p>}
      <h1 className="text-2xl font-bold">Products</h1>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {PRODUCTS.map((p) => (
          <li key={p.id} className="rounded-lg border border-slate-200 p-4">
            <p className="font-semibold">{p.name}</p>
            <p className="text-slate-600">{money(p.price)}</p>
            <button
              aria-label={`Add ${p.name} to cart`}
              className="mt-2 rounded bg-slate-900 px-3 py-1.5 text-sm text-white"
              onClick={() => {
                update((s) => ({ ...s, cart: { ...s.cart, [p.id]: (s.cart[p.id] ?? 0) + 1 } }));
                setAdded(p.name);
              }}
            >
              Add to cart
            </button>
          </li>
        ))}
      </ul>
      {added && (
        <p role="status" className="mt-4 text-sm text-slate-700">
          {added} added to your cart
        </p>
      )}
    </div>
  );
}
