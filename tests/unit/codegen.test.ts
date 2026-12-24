import { describe, expect, it, vi } from "vitest";
import { generateWithAI } from "@/lib/ai";
import { locator, toPlaywright } from "@/lib/codegen";
import { EXAMPLES } from "@/lib/examples";
import { generatePlan } from "@/lib/parser";
import { POST } from "@/app/api/v1/generate/route";

describe("Playwright code", () => {
  it("uses user-facing locators", () => {
    expect(locator({ by: "label", name: "Email" })).toBe('page.getByLabel("Email", { exact: true })');
    expect(locator({ by: "role", role: "button", name: "Log in" })).toBe('page.getByRole("button", { name: "Log in", exact: true })');
    expect(locator({ by: "testid", name: "cart-total" })).toBe('page.getByTestId("cart-total")');
  });

  it("writes one test per scenario, with the story as comments and safe string escaping", () => {
    const code = toPlaywright(generatePlan(EXAMPLES[0].story));
    expect(code).toContain('import { expect, test } from "@playwright/test";');
    expect(code.match(/\btest\(/g)).toHaveLength(6);
    expect(code).toContain("// apply the code SAVE10");
    expect(code).toContain('await expect(page.getByTestId("cart-total")).toHaveText("$81.00");');
    const tricky = toPlaywright(generatePlan('Go to the login page. Enter "a\\"b" into the Email field.', false));
    expect(tricky).toContain('.fill("a\\\\\\"b")');
  });
});

describe("AI mode (mocked provider)", () => {
  const env = { ANTHROPIC_API_KEY: "test" };
  const reply = (obj: unknown) => vi.fn(async () => new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify(obj) }] }), { status: 200 }));
  const goodPlan = {
    title: "Buy a headlamp",
    scenarios: [{ title: "Happy path", kind: "happy", steps: [{ action: "goto", value: "/sandbox" }, { action: "click", target: { by: "role", role: "button", name: "Add Headlamp to cart" } }, { action: "expectText", target: { by: "testid", name: "cart-count" }, value: "1" }] }],
  };

  it("accepts a plan that only uses things that exist in the app", async () => {
    const plan = await generateWithAI("Add the headlamp", env, reply(goodPlan) as unknown as typeof fetch);
    expect(plan.mode).toBe("anthropic");
    expect(plan.scenarios[0].steps).toHaveLength(3);
  });

  it("rejects invented selectors", async () => {
    const bad = { ...goodPlan, scenarios: [{ ...goodPlan.scenarios[0], steps: [{ action: "click", target: { by: "role", role: "button", name: "Buy now with 1-click" } }] }] };
    await expect(generateWithAI("x", env, reply(bad) as unknown as typeof fetch)).rejects.toThrow(/don't exist/);
  });
});

describe("POST /api/v1/generate", () => {
  const call = (body: unknown) => POST(new Request("http://x", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));

  it("returns a plan and code", async () => {
    const res = await call({ story: EXAMPLES[2].story });
    const { data } = await res.json();
    expect(data.plan.scenarios[0].steps.length).toBeGreaterThan(3);
    expect(data.code).toContain("test.describe(\"Cart basics\"");
  });

  it("validates input and says when nothing is testable", async () => {
    expect((await call({ story: "hi" })).status).toBe(400);
    const none = await call({ story: "We should make the website feel more modern and friendly." });
    expect(none.status).toBe(422);
  });
});
