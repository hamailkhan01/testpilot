"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DEMO_USER, activeBug, useShop } from "@/lib/shop";

export default function Login() {
  const router = useRouter();
  const { update } = useShop();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return setError("Email is required");
    // Planted bug: any password is accepted.
    const ok = email.trim().toLowerCase() === DEMO_USER.email && (password === DEMO_USER.password || activeBug() === "login");
    if (!ok) return setError("Wrong email or password");
    update((s) => ({ ...s, user: DEMO_USER.name }));
    router.push("/sandbox");
  };

  return (
    <form onSubmit={submit} className="max-w-sm space-y-3">
      <h1 className="text-2xl font-bold">Log in</h1>
      <p className="text-sm text-slate-500">
        Use {DEMO_USER.email} / {DEMO_USER.password}
      </p>
      <label className="block text-sm">
        Email
        <input className="mt-1 w-full rounded border border-slate-300 px-3 py-2" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="block text-sm">
        Password
        <input className="mt-1 w-full rounded border border-slate-300 px-3 py-2" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}
      <button className="rounded bg-slate-900 px-4 py-2 text-white">Log in</button>
    </form>
  );
}
