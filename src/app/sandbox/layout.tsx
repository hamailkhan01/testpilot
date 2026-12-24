import Link from "next/link";
import { CartLink } from "./CartLink";

export const metadata = { title: "DemoShop (test target)", robots: { index: false } };

export default function SandboxLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-white text-slate-900">
      <header className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
        <Link href="/sandbox" className="font-bold">
          🏕️ DemoShop
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/sandbox/login">Log in</Link>
          <CartLink />
        </nav>
      </header>
      <main className="mx-auto max-w-3xl p-5">{children}</main>
    </div>
  );
}
