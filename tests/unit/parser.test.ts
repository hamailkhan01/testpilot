import { describe, expect, it } from "vitest";
import { EXAMPLES } from "@/lib/examples";
import { clauses, generatePlan, normaliseMoney, splitTitle, storyToSteps } from "@/lib/parser";

const actions = (story: string) => storyToSteps(story).steps.map((s) => `${s.action}${s.target ? `:${s.target.name}` : ""}${s.value ? `=${s.value}` : ""}`);

describe("clauses", () => {
  it("splits sentences, commas and 'and then', and strips Given/When/Then and 'I can'", () => {
    expect(clauses("Given I am on the login page\nWhen I log in, then I can add the Headlamp to the cart and see a total of $35.")).toEqual([
      "am on the login page",
      "log in",
      "add the Headlamp to the cart",
      "see a total of $35",
    ]);
  });
  it("keeps quoted text together", () => {
    expect(clauses('I should see "Welcome back, Demo."')).toEqual(['see "Welcome back, Demo."']);
  });
});

describe("story to steps", () => {
  it("expands 'log in with valid details' and tracks the current page", () => {
    expect(actions("Log in with valid details. Add the Headlamp to the cart.")).toEqual([
      "goto=/sandbox/login",
      "fill:Email=demo@shop.test",
      "fill:Password=demo1234",
      "click:Log in",
      "click:Add Headlamp to cart",
    ]);
  });

  it("adds navigation the story leaves implicit", () => {
    expect(actions("Add the Rain Jacket to the cart. Apply the code SAVE10. The total is $108")).toEqual([
      "goto=/sandbox",
      "click:Add Rain Jacket to cart",
      "goto=/sandbox/cart",
      "fill:Discount code=SAVE10",
      "click:Apply",
      "expectText:cart-total=$108.00",
    ]);
  });

  it("understands quantities, counts, subtotals and removal", () => {
    expect(actions("Add the Water Bottle to the cart twice. The cart shows 2 items. The subtotal is $50. Remove the Water Bottle.")).toEqual([
      "goto=/sandbox",
      "click:Add Water Bottle to cart",
      "click:Add Water Bottle to cart",
      "expectText:cart-count=2",
      "goto=/sandbox/cart",
      "expectText:cart-subtotal=$50.00",
      "click:Remove Water Bottle",
    ]);
  });

  it("handles Given/When/Then with explicit fields and buttons", () => {
    expect(actions(EXAMPLES[1].story)).toEqual([
      "goto=/sandbox/login",
      "fill:Email=demo@shop.test",
      "fill:Password=demo1234",
      "click:Log in",
      "expectUrl=/sandbox",
      "expectVisible:Welcome back, Demo",
    ]);
  });

  it("lists what it can't test instead of guessing", () => {
    expect(storyToSteps("Add the Headlamp to the cart. Then I dance a little jig.").unknown).toEqual(["dance a little jig"]);
  });
});

describe("plans", () => {
  it("uses a title line, and adds matching edge cases", () => {
    const plan = generatePlan(EXAMPLES[0].story);
    expect(plan.title).toBe("Checkout with a discount code");
    expect(plan.scenarios.map((s) => s.title)).toEqual([
      "Happy path: the story as written",
      "Wrong password shows an error",
      "Empty email is rejected",
      "Invalid discount code is rejected",
      "Removing the item empties the cart",
      "Checkout needs a logged-in user",
    ]);
    expect(generatePlan(EXAMPLES[0].story, false).scenarios).toHaveLength(1);
  });

  it("doesn't treat a step as a title", () => {
    expect(splitTitle("Log in with valid details.\nAdd the Headlamp to the cart.").title).toBeUndefined();
    expect(splitTitle("Story: Buying a headlamp\nAdd the Headlamp to the cart.").title).toBe("Buying a headlamp");
  });

  it("formats money", () => {
    expect(normaliseMoney("$81")).toBe("$81.00");
    expect(normaliseMoney("1,250.5")).toBe("$1250.50");
  });
});
