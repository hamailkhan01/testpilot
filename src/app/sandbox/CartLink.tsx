"use client";

import Link from "next/link";
import { totals, useShop } from "@/lib/shop";

export function CartLink() {
  const { state } = useShop();
  const { count } = totals(state, "none");
  return (
    <Link href="/sandbox/cart">
      Cart (<span data-testid="cart-count">{count}</span>)
    </Link>
  );
}
