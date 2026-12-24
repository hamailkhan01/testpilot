"use client";

import { useEffect, useRef, useState } from "react";
import { Nav, btnPrimary, btnSecondary } from "@/components/ui";
import { describeStep } from "@/lib/codegen";
import { BUGS, EXAMPLES } from "@/lib/examples";
import { runScenarios, type ScenarioResult } from "@/lib/runner";
import type { Plan } from "@/lib/types";

const KIND_STYLE = { happy: "bg-emerald-100 text-emerald-800", negative: "bg-rose-100 text-rose-800", edge: "bg-amber-100 text-amber-800" } as const;
const ICON = { pending: "○", running: "◐", passed: "✓", failed: "✕", skipped: "–" } as const;
const ICON_COLOR = { pending: "text-slate-300", running: "text-cyan-600", passed: "text-emerald-600", failed: "text-rose-600", skipped: "text-slate-400" } as const;

export default function Studio() {
  const [story, setStory] = useState(EXAMPLES[0].story);
  const [suggest, setSuggest] = useState(true);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [code, setCode] = useState("");
  const [tab, setTab] = useState<"plan" | "code">("plan");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [bug, setBug] = useState("none");
  const [results, setResults] = useState<ScenarioResult[] | null>(null);
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const stop = useRef(false);

  useEffect(() => {
    document.documentElement.dataset.studio = "ready";
  }, []);

  const generate = async () => {
    setBusy(true);
    setError("");
    setResults(null);
    try {
      const res = await fetch("/api/v1/generate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ story, includeSuggestions: suggest }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? "Couldn't generate tests");
      setPlan(json.data.plan);
      setCode(json.data.code);
      setTab("plan");
    } catch (e) {
      setError((e as Error).message);
      setPlan(null);
    } finally {
      setBusy(false);
    }
  };

  const run = async () => {
    if (!plan || !frame.current) return;
    stop.current = false;
    setRunning(true);
    await runScenarios(frame.current, plan.scenarios, bug, setResults, { stepDelay: 120, shouldStop: () => stop.current });
    setRunning(false);
  };

  const passed = results?.filter((r) => r.status === "passed").length ?? 0;
  const failed = results?.filter((r) => r.status === "failed").length ?? 0;
  const finished = results && !running && results.every((r) => r.status === "passed" || r.status === "failed");

  return (
    <div className="min-h-dvh">
      <Nav />
      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section className="space-y-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Studio</h1>
            <p className="text-sm text-slate-500">Write a user story in plain English. TestPilot turns it into tests, adds edge cases, writes Playwright code and runs it.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((e) => (
              <button key={e.name} className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:border-cyan-400" onClick={() => setStory(e.story)}>
                {e.name}
              </button>
            ))}
          </div>
          <textarea
            aria-label="User story"
            className="min-h-[220px] w-full rounded-xl border border-slate-300 bg-white p-4 font-mono text-sm leading-relaxed outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
            value={story}
            onChange={(e) => setStory(e.target.value)}
          />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={suggest} onChange={(e) => setSuggest(e.target.checked)} /> Add edge cases a tester would check
          </label>
          <button className={`${btnPrimary} w-full py-3`} onClick={generate} disabled={busy || story.trim().length < 10}>
            {busy ? "Generating…" : "Generate tests"}
          </button>
          {error && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800" data-testid="generate-error">
              {error}
            </p>
          )}

          {plan && (
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="flex border-b border-slate-200 text-sm font-semibold">
                {(["plan", "code"] as const).map((t) => (
                  <button key={t} onClick={() => setTab(t)} className={`px-4 py-2.5 ${tab === t ? "border-b-2 border-cyan-600 text-cyan-700" : "text-slate-500"}`}>
                    {t === "plan" ? `Test plan (${plan.scenarios.length})` : "Playwright code"}
                  </button>
                ))}
              </div>
              {tab === "plan" ? (
                <div className="max-h-[520px] space-y-4 overflow-y-auto p-4" data-testid="plan">
                  {plan.unknown.length > 0 && (
                    <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900" data-testid="unknown">
                      ⚠️ Couldn&apos;t turn these into steps, so they aren&apos;t tested: {plan.unknown.map((u) => `“${u}”`).join(", ")}. Try rephrasing.
                    </p>
                  )}
                  {plan.scenarios.map((sc, i) => (
                    <div key={i}>
                      <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <span className={`rounded-full px-2 py-0.5 text-[11px] ${KIND_STYLE[sc.kind]}`}>{sc.kind}</span>
                        {sc.title}
                        {sc.origin === "suggested" && <span className="text-xs font-normal text-slate-400">suggested</span>}
                      </p>
                      <ol className="ml-1 mt-1 space-y-0.5 text-xs text-slate-600">
                        {sc.steps.map((s, j) => (
                          <li key={j}>
                            {j + 1}. {describeStep(s)}
                          </li>
                        ))}
                      </ol>
                    </div>
                  ))}
                  <p className="text-xs text-slate-400">Generated with {plan.mode === "rules" ? "the rule-based parser (no AI key set)" : plan.mode}.</p>
                </div>
              ) : (
                <div className="p-4">
                  <div className="mb-2 flex gap-2">
                    <button
                      className={btnSecondary}
                      onClick={() => {
                        void navigator.clipboard?.writeText(code);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1500);
                      }}
                    >
                      {copied ? "Copied" : "Copy"}
                    </button>
                    <a className={btnSecondary} href={`data:text/plain;charset=utf-8,${encodeURIComponent(code)}`} download="story.spec.ts">
                      Download .spec.ts
                    </a>
                  </div>
                  <pre className="max-h-[460px] overflow-auto rounded-lg bg-slate-900 p-4 text-xs leading-relaxed text-slate-100" data-testid="code">
                    {code}
                  </pre>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              App state
              <select aria-label="Inject a bug" value={bug} onChange={(e) => setBug(e.target.value)} className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm">
                {BUGS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="ml-auto flex gap-2">
              {running && (
                <button className={btnSecondary} onClick={() => (stop.current = true)}>
                  Stop
                </button>
              )}
              <button className={btnPrimary} onClick={run} disabled={!plan || running}>
                {running ? "Running…" : "Run all tests"}
              </button>
            </div>
          </div>

          {finished && (
            <div className={`rounded-xl p-4 text-sm font-semibold text-white ${failed ? "bg-rose-600" : "bg-emerald-600"}`} data-testid="summary">
              {failed ? `${failed} failed, ${passed} passed` : `All ${passed} tests passed`}
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-100 px-3 py-2 text-xs text-slate-500">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="ml-2">DemoShop: the app under test</span>
            </div>
            <iframe ref={frame} title="App under test" src="/sandbox" className="h-[360px] w-full" />
          </div>

          {results && plan && (
            <div className="space-y-3" data-testid="results">
              {plan.scenarios.map((sc, i) => {
                const r = results[i];
                return (
                  <div key={i} className="rounded-xl border border-slate-200 bg-white p-3" data-testid="scenario-result" data-status={r.status}>
                    <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <span className={ICON_COLOR[r.status === "pending" ? "pending" : r.status]}>{ICON[r.status]}</span>
                      {sc.title}
                      {r.ms != null && <span className="ml-auto text-xs font-normal text-slate-400">{r.ms} ms</span>}
                    </p>
                    <ol className="mt-1 space-y-0.5 text-xs">
                      {sc.steps.map((s, j) => {
                        const st = r.steps[j];
                        return (
                          <li key={j} className="flex gap-2">
                            <span className={`w-3 ${ICON_COLOR[st.status]}`}>{ICON[st.status]}</span>
                            <span className={st.status === "failed" ? "text-rose-700" : "text-slate-600"}>
                              {describeStep(s)}
                              {st.message && <span className="block font-medium">{st.message}</span>}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
