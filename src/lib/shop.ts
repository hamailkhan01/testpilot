"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/** DemoShop: the small app TestPilot tests. State lives in sessionStorage so every test run can start clean. */
export const PRODUCTS = [
  { id: "backpack", name: "Trail Backpack", price: 90 },
  { id: "bottle", name: "Water Bottle", price: 25 },
  { id: "headlamp", name: "Headlamp", price: 35 },
  { id: "jacket", name: "Rain Jacket", price: 120 },
];
export const DEMO_USER = { email: "demo@shop.test", password: "demo1234", name: "Demo" };
export const CODES: Record<string, number> = { SAVE10: 0.1 };
export type Bug = "none" | "discount" | "login";

interface ShopState {
  user: string | null;
  cart: Record<string, number>;
  code: string | null;
}
const KEY = "demoshop";
const EMPTY: ShopState = { user: null, cart: {}, code: null };

export function readState(): ShopState {
  if (typeof window === "undefined") return EMPTY;
  try {
    return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(KEY) ?? "{}") };
  } catch {
    return EMPTY;
  }
}
export function writeState(s: ShopState) {
  sessionStorage.setItem(KEY, JSON.stringify(s));
}
export function activeBug(): Bug {
  if (typeof window === "undefined") return "none";
  const q = new URLSearchParams(window.location.search).get("bug");
  return ((q ?? sessionStorage.getItem("tp-bug")) as Bug) || "none";
}

// One shared store, so every component (e.g. the cart counter in the header) updates together.
const listeners = new Set<() => void>();
let cache: { raw: string | null; state: ShopState } = { raw: null, state: EMPTY };
function snapshot(): ShopState {
  const raw = sessionStorage.getItem(KEY);
  if (raw !== cache.raw) cache = { raw, state: readState() };
  return cache.state;
}

export function useShop() {
  const state = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    snapshot,
    () => EMPTY,
  );
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
    document.documentElement.dataset.ready = "1";
  }, []);
  // Always build on what's stored, so a very fast click right after a page load can't overwrite the login.
  const update = (fn: (s: ShopState) => ShopState) => {
    writeState(fn(readState()));
    listeners.forEach((l) => l());
  };
  return { state, ready, update };
}

export const money = (n: number) => `$${n.toFixed(2)}`;

export function totals(state: ShopState, bug: Bug) {
  const items = Object.entries(state.cart)
    .map(([id, qty]) => ({ product: PRODUCTS.find((p) => p.id === id)!, qty }))
    .filter((i) => i.product && i.qty > 0);
  const subtotal = items.reduce((s, i) => s + i.product.price * i.qty, 0);
  const rate = state.code ? (CODES[state.code] ?? 0) : 0;
  // Planted bug: the discount is accepted but never subtracted.
  const discount = bug === "discount" ? 0 : Math.round(subtotal * rate * 100) / 100;
  return { items, subtotal, discount, total: subtotal - discount, count: items.reduce((s, i) => s + i.qty, 0) };
}
