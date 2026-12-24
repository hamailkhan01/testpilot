"use client";

import { describeStep } from "./codegen";
import type { Scenario, Step, Target } from "./types";

export type StepStatus = "pending" | "running" | "passed" | "failed" | "skipped";
export interface StepResult {
  status: StepStatus;
  message?: string;
  ms?: number;
}
export interface ScenarioResult {
  status: "pending" | "running" | "passed" | "failed";
  steps: StepResult[];
  ms?: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();

function visible(el: Element): boolean {
  const r = (el as HTMLElement).getBoundingClientRect?.();
  return !!r && r.width > 0 && r.height > 0;
}

/** Finds an element the way Playwright's user-facing locators do (label, role + name, test id, text). */
export function find(doc: Document, t: Target): HTMLElement | null {
  const name = t.name.toLowerCase();
  if (t.by === "testid") return doc.querySelector<HTMLElement>(`[data-testid="${CSS.escape(t.name)}"]`);
  if (t.by === "label") {
    for (const label of Array.from(doc.querySelectorAll("label"))) {
      const own = clean(Array.from(label.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join(" ")) || clean(label.textContent);
      if (own.toLowerCase() === name) return (label.control as HTMLElement) ?? label.querySelector("input,textarea,select");
    }
    return doc.querySelector<HTMLElement>(`[aria-label="${CSS.escape(t.name)}" i]`);
  }
  if (t.by === "role") {
    const sel = t.role === "link" ? "a,[role=link]" : "button,[role=button],input[type=submit],input[type=button]";
    return Array.from(doc.querySelectorAll<HTMLElement>(sel)).find((el) => visible(el) && clean(el.getAttribute("aria-label") ?? el.textContent ?? (el as HTMLInputElement).value).toLowerCase() === name) ?? null;
  }
  // text: the smallest visible element whose text equals (or contains) the wanted text
  const all = Array.from(doc.body?.querySelectorAll<HTMLElement>("*") ?? []).filter((el) => visible(el) && clean(el.textContent).toLowerCase().includes(name));
  all.sort((a, b) => clean(a.textContent).length - clean(b.textContent).length);
  return all[0] ?? null;
}

async function until<T>(fn: () => T | null | undefined | false, timeout = 3000): Promise<T | null> {
  const end = Date.now() + timeout;
  for (;;) {
    const v = fn();
    if (v) return v;
    if (Date.now() > end) return null;
    await sleep(50);
  }
}

function flash(el: HTMLElement, ok = true) {
  const prev = el.style.outline;
  el.style.outline = `3px solid ${ok ? "#06b6d4" : "#e11d48"}`;
  el.style.outlineOffset = "2px";
  setTimeout(() => (el.style.outline = prev), 600);
}

function setValue(el: HTMLElement, value: string) {
  const win = el.ownerDocument.defaultView as Window & typeof globalThis;
  const proto = el instanceof win.HTMLTextAreaElement ? win.HTMLTextAreaElement.prototype : win.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, value); // React tracks the native setter
  el.dispatchEvent(new win.Event("input", { bubbles: true }));
  el.dispatchEvent(new win.Event("change", { bubbles: true }));
}

/** Executes one step inside the iframe. Throws an Error with a readable message on failure. */
export async function runStep(frame: HTMLIFrameElement, step: Step): Promise<void> {
  const doc = () => frame.contentDocument!;
  if (step.action === "goto") {
    await new Promise<void>((resolve) => {
      frame.addEventListener("load", () => resolve(), { once: true });
      frame.src = step.value ?? "/";
    });
    if (!(await until(() => doc()?.documentElement.dataset.ready === "1", 8000))) throw new Error(`${step.value} didn't finish loading`);
    return;
  }
  if (step.action === "expectUrl") {
    const ok = await until(() => frame.contentWindow?.location.pathname === step.value);
    if (!ok) throw new Error(`Expected to be on ${step.value} but the page is ${frame.contentWindow?.location.pathname}`);
    return;
  }
  const t = step.target!;
  if (step.action === "expectText") {
    let last = "";
    const ok = await until(() => {
      const el = find(doc(), t);
      last = el ? clean(el.textContent) : "(not found)";
      return el && last === step.value ? el : null;
    });
    if (!ok) throw new Error(`Expected ${t.name} to read "${step.value}" but it reads "${last}"`);
    flash(ok);
    return;
  }
  const el = await until(() => find(doc(), t));
  if (!el) throw new Error(step.action === "expectVisible" ? `Couldn't see "${t.name}" on the page` : `Couldn't find ${describeStep(step).replace(/^(Click|Type "[^"]*" into) /, "")}`);
  flash(el);
  if (step.action === "fill") setValue(el, step.value ?? "");
  if (step.action === "click") {
    if ((el as HTMLButtonElement).disabled) throw new Error(`"${t.name}" is disabled`);
    el.click();
    await sleep(150);
  }
}

/**
 * Runs scenarios one after another in the iframe. Each scenario starts with a clean app state.
 * `bug` switches on a planted bug in DemoShop so you can watch the tests catch it.
 */
export async function runScenarios(
  frame: HTMLIFrameElement,
  scenarios: Scenario[],
  bug: string,
  onUpdate: (results: ScenarioResult[]) => void,
  opts: { stepDelay?: number; shouldStop?: () => boolean } = {},
): Promise<ScenarioResult[]> {
  const results: ScenarioResult[] = scenarios.map((s) => ({ status: "pending", steps: s.steps.map(() => ({ status: "pending" as StepStatus })) }));
  const emit = () => onUpdate(results.map((r) => ({ ...r, steps: [...r.steps] })));
  emit();
  for (const [i, sc] of scenarios.entries()) {
    if (opts.shouldStop?.()) break;
    const r = results[i];
    r.status = "running";
    const t0 = performance.now();
    sessionStorage.removeItem("demoshop");
    sessionStorage.setItem("tp-bug", bug);
    let failed = false;
    for (const [j, step] of sc.steps.entries()) {
      if (failed) {
        r.steps[j] = { status: "skipped" };
        continue;
      }
      r.steps[j] = { status: "running" };
      emit();
      const s0 = performance.now();
      try {
        await runStep(frame, step);
        r.steps[j] = { status: "passed", ms: Math.round(performance.now() - s0) };
      } catch (e) {
        r.steps[j] = { status: "failed", message: (e as Error).message, ms: Math.round(performance.now() - s0) };
        failed = true;
      }
      emit();
      if (opts.stepDelay) await sleep(opts.stepDelay);
    }
    r.status = failed ? "failed" : "passed";
    r.ms = Math.round(performance.now() - t0);
    emit();
  }
  sessionStorage.removeItem("tp-bug");
  return results;
}
