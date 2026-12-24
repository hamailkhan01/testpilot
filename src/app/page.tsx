import Link from "next/link";
import { Nav, btnPrimary, btnSecondary } from "@/components/ui";

const STEPS = [
  ["1. Write the story", "Plain English or Given/When/Then: \"log in, add the backpack, apply SAVE10, see $81.00\"."],
  ["2. Get a test plan", "The happy path plus the edge cases testers add: wrong password, empty email, bad discount code, empty cart."],
  ["3. Get Playwright code", "Readable, user-facing locators (labels, roles, test ids). Copy it or download a .spec.ts that runs in CI."],
  ["4. Run it live", "Watch every step run against the demo app in your browser. Switch on a planted bug and see which test catches it."],
];

export default function Home() {
  return (
    <div className="min-h-dvh bg-white">
      <Nav />
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-14">
        <p className="inline-flex rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-cyan-200">AI-assisted QA · Playwright</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          From user story to <span className="text-cyan-600">running tests</span> in one click
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-600">
          TestPilot reads acceptance criteria, plans the tests a careful QA engineer would write, generates Playwright code and runs it, so bugs are caught before your users find them.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/studio" className={`${btnPrimary} px-5 py-3 text-base`}>
            Open the Studio
          </Link>
          <a href="/sandbox" target="_blank" className={`${btnSecondary} px-5 py-3 text-base`}>
            See the demo app
          </a>
        </div>
        <div className="mt-14 grid gap-4 md:grid-cols-4">
          {STEPS.map(([t, d]) => (
            <div key={t} className="rounded-xl border border-slate-200 p-5">
              <h2 className="font-bold text-slate-900">{t}</h2>
              <p className="mt-2 text-sm text-slate-600">{d}</p>
            </div>
          ))}
        </div>
        <div className="mt-14 rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <h2 className="text-lg font-bold text-slate-900">Honest about what&apos;s tested</h2>
          <p className="mt-2 text-sm text-slate-600">
            Anything in the story that can&apos;t be turned into a step is listed, not silently dropped. The AI mode (Claude or OpenAI) may only use pages, fields and buttons that exist in the app; otherwise TestPilot falls back to its rule-based parser.
            The generated code in this repo runs in CI with real Playwright on every push.
          </p>
        </div>
      </section>
      <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500">
        Portfolio project by{" "}
        <a href="https://github.com/hamailkhan01" className="font-medium text-slate-700 hover:underline">
          Hamail Aslam Khan
        </a>{" "}
        · Next.js, TypeScript, Playwright, Vitest
      </footer>
    </div>
  );
}
