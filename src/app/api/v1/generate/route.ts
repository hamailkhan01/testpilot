import { NextResponse } from "next/server";
import { z } from "zod";
import { aiMode, generateWithAI } from "@/lib/ai";
import { toPlaywright } from "@/lib/codegen";
import { generatePlan } from "@/lib/parser";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({ story: z.string().trim().min(10, "Write at least one sentence.").max(4000), includeSuggestions: z.boolean().default(true) });

/** POST /api/v1/generate: user story in, test plan and Playwright code out. */
export async function POST(req: Request) {
  const json = await req.json().catch(() => undefined);
  const parsed = Body.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "validation_error", message: parsed.error.issues[0]?.message ?? "Invalid body" } }, { status: 400 });
  }
  const { story, includeSuggestions } = parsed.data;
  let plan = generatePlan(story, includeSuggestions);
  if (aiMode(process.env) !== "rules") {
    try {
      plan = await generateWithAI(story, process.env);
      if (!includeSuggestions) plan.scenarios = plan.scenarios.slice(0, 1);
    } catch {
      // keep the rule-based plan
    }
  }
  if (!plan.scenarios.length) {
    return NextResponse.json({ error: { code: "nothing_to_test", message: "I couldn't turn this story into steps. Try phrases like \"log in\", \"add the Headlamp to the cart\", \"apply the code SAVE10\", \"see a total of $31.50\"." }, data: { plan } }, { status: 422 });
  }
  return NextResponse.json({ data: { plan, code: toPlaywright(plan) } });
}
