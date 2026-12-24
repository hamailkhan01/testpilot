import Link from "next/link";

export const btn = "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";
export const btnPrimary = `${btn} bg-cyan-600 text-white hover:bg-cyan-700`;
export const btnSecondary = `${btn} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 font-bold text-slate-900">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-cyan-600 text-sm text-white">TP</span>
      TestPilot
    </span>
  );
}

export function Nav() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link href="/">
          <Logo />
        </Link>
        <nav className="flex items-center gap-5 text-sm text-slate-600">
          <Link href="/studio" className="hover:text-slate-900">
            Studio
          </Link>
          <a href="/sandbox" target="_blank" className="hover:text-slate-900">
            DemoShop
          </a>
          <a href="https://github.com/hamailkhan01/testpilot" className="hover:text-slate-900">
            GitHub
          </a>
        </nav>
      </div>
    </header>
  );
}
