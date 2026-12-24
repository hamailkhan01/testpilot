"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CODES, activeBug, money, totals, useShop } from "@/lib/shop";

export default function Cart() {
  const router = useRouter();
  const { state, update } = useShop();
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const t = totals(state, activeBug());

  if (!t.items.length) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Your cart</h1>
        <p className="mt-4 text-slate-600">Your cart is empty</p>
      </div>
    );
  }
  return (
    <div>
      <h1 className="text-2xl font-bold">Your cart</h1>
      <ul className="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200">
        {t.items.map(({ product, qty }) => (
          <li key={product.id} className="flex items-center justify-between p-3">
            <span>
              {product.name} × {qty}
            </span>
            <span className="flex items-center gap-3">
              {money(product.price * qty)}
              <button
                aria-label={`Remove ${product.name}`}
                className="text-sm text-rose-700"
                onClick={() => {
                  const cart = { ...state.cart };
                  delete cart[product.id];
                  update((s) => ({ ...s, cart }));
                }}
              >
                Remove
              </button>
            </span>
          </li>
        ))}
      </ul>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const c = code.trim().toUpperCase();
          if (CODES[c] == null) return setMsg("Invalid discount code");
          update((s) => ({ ...s, code: c }));
          setMsg(`Code ${c} applied`);
        }}
      >
        <label className="flex-1 text-sm">
          Discount code
          <input className="mt-1 w-full rounded border border-slate-300 px-3 py-2" value={code} onChange={(e) => setCode(e.target.value)} />
        </label>
        <button className="self-end rounded border border-slate-300 px-4 py-2">Apply</button>
      </form>
      {msg && (
        <p role="status" className="mt-2 text-sm">
          {msg}
        </p>
      )}
      <dl className="mt-4 space-y-1 text-sm">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd data-testid="cart-subtotal">{money(t.subtotal)}</dd>
        </div>
        {state.code && (
          <div className="flex justify-between text-emerald-700">
            <dt>Discount ({state.code})</dt>
            <dd>−{money(t.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between text-base font-bold">
          <dt>Total</dt>
          <dd data-testid="cart-total">{money(t.total)}</dd>
        </div>
      </dl>
      {!state.user && <p className="mt-3 text-sm text-amber-700">Log in to check out</p>}
      <button className="mt-4 w-full rounded bg-emerald-600 py-2 font-semibold text-white disabled:opacity-50" disabled={!state.user} onClick={() => router.push("/sandbox/checkout")}>
        Checkout
      </button>
    </div>
  );
}
