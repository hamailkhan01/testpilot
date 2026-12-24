import { z } from "zod";
import { APP_MAP } from "./app-map";
import { SUGGESTIONS, splitTitle, storyToSteps } from "./parser";
import type { Plan } from "./types";

type Env = Record<string, string | undefined>;

export function aiMode(env: Env): "anthropic" | "openai" | "rules" {
  const pref = env.AI_PROVIDER?.toLowerCase();
  if (pref === "openai" && env.OPENAI_API_KEY) return "openai";
  if (pref === "anthropic" && env.ANTHROPIC_API_KEY) return "anthropic";
  if (env.ANTHROPIC_API_KEY) return "anthropic";
  if (env.OPENAI_API_KEY) return "openai";
  return "rules";
}

const TargetSchema = z.object({ by: z.enum(["label", "role", "testid", "text"]), name: z.string().min(1).max(120), role: z.enum(["button", "link"]).optional() });
const StepSchema = z.object({ action: z.enum(["goto", "fill", "click", "expectText", "expectVisible", "expectUrl"]), target: TargetSchema.optional(), value: z.string().max(200).optional(), source: z.string().max(300).default("") });
const PlanSchema = z.object({
  title: z.string().min(1).max(120),
  scenarios: z.array(z.object({ title: z.string().min(1).max(120), kind: z.enum(["happy", "negative", "edge"]), steps: z.array(StepSchema).min(1).max(40) })).min(1).max(8),
  unknown: z.array(z.string()).max(20).default([]),
});

/** Keeps only steps that point at things that exist in the app map, so the AI can't invent selectors. */
function grounded(plan: z.infer<typeof PlanSchema>): boolean {
  const pages = Object.values(APP_MAP.pages);
  const buttons = ["Log in", "Apply", "Checkout", "Place order", ...APP_MAP.products.flatMap((p) => [`Add ${p} to cart`, `Remove ${p}`])];
  const ids = Object.values(APP_MAP.testIds);
  return plan.scenarios.every((sc) =>
    sc.steps.every((s) => {
      if (s.action === "goto" || s.action === "expectUrl") return pages.includes(s.value ?? "");
      if (!s.target) return false;
      if (s.target.by === "label") return APP_MAP.fields.includes(s.target.name);
      if (s.target.by === "role") return buttons.includes(s.target.name);
      if (s.target.by === "testid") return ids.includes(s.target.name);
      return true; // text assertions may quote any wording from the story
    }),
  );
}

const SYSTEM = `You are a senior QA engineer. Convert a user story into Playwright test steps for the app described in APP_MAP.
Use ONLY pages, field labels, button names and test ids from APP_MAP. Actions: goto(value=path), fill(target label, value), click(target role button), expectText(target testid, value), expectVisible(target text), expectUrl(value=path).
Scenario 1 is the story as written (kind "happy"). Add up to 4 extra scenarios a careful tester would add (kind "negative" or "edge").
Each scenario must be independent: start with goto, log in again if needed. Put parts of the story you can't test in "unknown".
Reply with JSON only: {"title", "scenarios":[{"title","kind","steps":[{"action","target":{"by","name","role"},"value","source"}]}], "unknown":[]}`;

export async function generateWithAI(story: string, env: Env, f: typeof fetch = fetch): Promise<Plan> {
  const mode = aiMode(env);
  const user = `APP_MAP:\n${JSON.stringify(APP_MAP)}\n\nSTORY:\n${story.slice(0, 4000)}`;
  let raw = "";
  if (mode === "anthropic") {
    const res = await f("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: env.ANTHROPIC_MODEL || "claude-haiku-5-5", max_tokens: 3000, system: SYSTEM, messages: [{ role: "user", content: user }] }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`anthropic ${res.status}`);
    raw = ((await res.json()) as { content?: { type: string; text?: string }[] }).content?.find((b) => b.type === "text")?.text ?? "";
  } else if (mode === "openai") {
    const res = await f("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${env.OPENAI_API_KEY}` },
      body: JSON.stringify({ model: env.OPENAI_MODEL || "gpt-4o-mini", response_format: { type: "json_object" }, messages: [{ role: "system", content: SYSTEM }, { role: "user", content: user }] }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`openai ${res.status}`);
    raw = ((await res.json()) as { choices?: { message?: { content?: string } }[] }).choices?.[0]?.message?.content ?? "";
  } else throw new Error("No AI provider");
  const parsed = PlanSchema.parse(JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)));
  if (!grounded(parsed)) throw new Error("AI used selectors that don't exist in the app");
  return { ...parsed, scenarios: parsed.scenarios.map((s, i) => ({ ...s, origin: i === 0 ? "story" : "suggested" })), mode };
}

export { SUGGESTIONS, splitTitle, storyToSteps };
