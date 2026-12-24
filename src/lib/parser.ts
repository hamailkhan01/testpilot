import { APP_MAP } from "./app-map";
import type { Plan, Scenario, Step } from "./types";

const M = APP_MAP;
const quoteRe = /["“'‘]([^"”'’]+)["”'’]/;

/** "$81" -> "$81.00", "81.5" -> "$81.50" */
export function normaliseMoney(raw: string): string {
  const n = Number(raw.replace(/[^\d.]/g, ""));
  return Number.isFinite(n) ? `$${n.toFixed(2)}` : raw;
}

function pageFrom(text: string): string | undefined {
  const t = text.toLowerCase();
  for (const [page, words] of Object.entries(M.pageWords)) if (words.some((w) => new RegExp(`\\b${w}\\b`).test(t))) return page;
  return undefined;
}

function productFrom(text: string): string | undefined {
  const t = text.toLowerCase();
  return M.products.find((p) => t.includes(p.toLowerCase())) ?? M.products.find((p) => p.toLowerCase().split(" ").some((w) => w.length > 4 && t.includes(w.toLowerCase())));
}

function fieldFrom(text: string): string | undefined {
  const t = text.toLowerCase();
  if (/\b(discount|promo|coupon|voucher)\b/.test(t)) return "Discount code";
  return M.fields.find((f) => t.includes(f.toLowerCase()));
}

/** Splits a story into clauses: lines, sentences, "and"/"then" joins; strips Given/When/Then and "I can/should". */
export function clauses(story: string): string[] {
  // Protect punctuation inside quotes ("Welcome back, Demo") from the clause splitter.
  const protectedStory = story.replace(/["“]([^"”]*)["”]/g, (m) => m.replace(/,/g, "\u0001").replace(/\./g, "\u0002"));
  return protectedStory
    .split(/\n|(?<=[.;!])\s+|,\s*(?:and\s+|then\s+)?|\s+(?:and then|then|and)\s+(?=(?:i|they|the|a|it|see|go|open|visit|click|press|tap|log|sign|add|apply|enter|type|fill|remove|check|place|should|can|be)\b)/i)
    .map((c) =>
      c
        .trim()
        .replace(/^(given|when|then|and|but)\s+/i, "")
        .replace(/^(as an? [^,]+?,?\s+)?(i|the user|a user|the shopper|a shopper|the customer|they)\s+(can|should|must|will|want to|am able to|is able to|are able to)?\s*/i, "")
        .replace(/[.;!]+$/, "")
        .replace(/\u0001/g, ",")
        .replace(/\u0002/g, ".")
        .trim(),
    )
    .filter((c) => c.length > 1 && !/^(story|feature|scenario|acceptance criteria)\s*:?$/i.test(c));
}

interface Ctx {
  page?: string;
  loggedIn: boolean;
}

const goto = (page: string, source: string): Step => ({ action: "goto", value: M.pages[page], source });
const ensure = (ctx: Ctx, page: string, source: string, out: Step[]) => {
  if (ctx.page !== page) {
    out.push(goto(page, source));
    ctx.page = page;
  }
};

function login(ctx: Ctx, source: string, password: string, email = M.user.email): Step[] {
  const s: Step[] = [goto("login", source)];
  if (email) s.push({ action: "fill", target: { by: "label", name: "Email" }, value: email, source });
  s.push({ action: "fill", target: { by: "label", name: "Password" }, value: password, source });
  s.push({ action: "click", target: { by: "role", role: "button", name: "Log in" }, source });
  ctx.page = "login";
  return s;
}

/** Turns one clause into steps. Returns null when the clause isn't understood. */
export function parseClause(clause: string, ctx: Ctx): Step[] | null {
  const c = clause.trim();
  const t = c.toLowerCase();
  const out: Step[] = [];
  const quoted = c.match(quoteRe)?.[1];

  // Expectations first ("see ...", "should be ...", "the total is ...")
  if (/\b(see|sees|shown|shows|display|displays|appear|appears|is|are|equals?|be)\b/.test(t) && /\b(total|subtotal|cart has|cart shows|items? in|logged in|error|message|confirm|order number|empty|on the|redirected|welcome)\b|see\b/.test(t)) {
    const money = c.match(/\$\s?\d[\d,]*(?:\.\d{1,2})?|\b\d+\.\d{2}\b/)?.[0];
    if (money && /\b(sub)?total\b/.test(t)) {
      const onCheckout = ctx.page === "checkout";
      if (!onCheckout) ensure(ctx, "cart", c, out);
      const id = onCheckout ? M.testIds.checkoutTotal : /\bsubtotal\b/.test(t) ? M.testIds.cartSubtotal : M.testIds.cartTotal;
      out.push({ action: "expectText", target: { by: "testid", name: id }, value: normaliseMoney(money), source: c });
      return out;
    }
    const count = t.match(/\b(\d+)\s+items?\b/)?.[1] ?? (/\b(one)\s+item\b/.test(t) ? "1" : undefined);
    if (count && /\bcart\b/.test(t)) return [{ action: "expectText", target: { by: "testid", name: M.testIds.cartCount }, value: count, source: c }];
    if (/\blogged in\b|\bwelcome\b/.test(t) && !quoted) return [{ action: "expectVisible", target: { by: "text", name: M.messages.loggedIn }, source: c }];
    if (/\b(order (is )?confirmed|confirmation|order number)\b/.test(t)) return [{ action: "expectVisible", target: { by: "text", name: M.messages.orderConfirmed }, source: c }];
    if (/\bcart is empty\b|\bempty cart\b/.test(t)) {
      ensure(ctx, "cart", c, out);
      out.push({ action: "expectVisible", target: { by: "text", name: M.messages.emptyCart }, source: c });
      return out;
    }
    if (/\berror\b/.test(t) && !quoted) {
      const msg = /\bcode\b/.test(t) ? M.messages.invalidCode : /\bemail\b.*\brequired\b|\brequired\b/.test(t) ? M.messages.emailRequired : M.messages.wrongLogin;
      return [{ action: "expectVisible", target: { by: "text", name: msg }, source: c }];
    }
    const onPage = t.match(/\b(?:be|is|am|are|end up|land|redirected)\b.*\bon the (.+?) page\b|\bredirected to the (.+?)(?: page)?$/);
    if (onPage) {
      const page = pageFrom(onPage[1] ?? onPage[2] ?? "");
      if (page) {
        ctx.page = page;
        return [{ action: "expectUrl", value: M.pages[page], source: c }];
      }
    }
    if (quoted) return [{ action: "expectVisible", target: { by: "text", name: quoted }, source: c }];
    const after = c.match(/\bsee (?:the |a |an )?(?:message |text )?(.+)$/i)?.[1];
    if (after && after.length > 2 && !/\b(total|cart|item)\b/i.test(after)) return [{ action: "expectVisible", target: { by: "text", name: after.replace(/^["“]|["”]$/g, "") }, source: c }];
  }

  // Log in (but "click the Log in button" is a plain click, handled below)
  if (/\b(log ?in|sign ?in|logs in|signs in)\b/.test(t) && !/\bpage\b/.test(t) && !/^(click|clicks|press|presses|tap|taps)\b/.test(t)) {
    if (/\b(wrong|invalid|incorrect|bad)\b.*\bpassword\b|\bpassword\b.*\b(wrong|invalid|incorrect)\b/.test(t)) return login(ctx, c, "wrong-password");
    if (/\b(empty|blank|without (an |the )?)\s*email\b|\bno email\b/.test(t)) return login(ctx, c, "anything", "");
    const steps = login(ctx, c, M.user.password);
    ctx.loggedIn = true;
    ctx.page = "products";
    return steps;
  }

  // Navigation
  if (/^(go|goes|navigate|navigates|open|opens|visit|visits|browse|browses|start|starts)\b/.test(t) || /\bon the .+ page$/.test(t)) {
    const page = pageFrom(t);
    if (page) {
      ctx.page = page;
      return [goto(page, c)];
    }
  }

  // Add / remove products
  if (/\b(add|adds|put|puts)\b/.test(t)) {
    const product = productFrom(c);
    if (product) {
      ensure(ctx, "products", c, out);
      const word = t.match(/\b(twice|two times|three times|thrice|\d+ times|\d+ of)\b/)?.[1] ?? "";
      const times = /twice|two/.test(word) ? 2 : /three|thrice/.test(word) ? 3 : Number(word.match(/\d+/)?.[0]) || 1;
      for (let i = 0; i < Math.min(times, 5); i++) out.push({ action: "click", target: { by: "role", role: "button", name: `Add ${product} to cart` }, source: c });
      return out;
    }
  }
  if (/\b(remove|removes|delete|deletes)\b/.test(t)) {
    const product = productFrom(c);
    if (product) {
      ensure(ctx, "cart", c, out);
      out.push({ action: "click", target: { by: "role", role: "button", name: `Remove ${product}` }, source: c });
      return out;
    }
  }

  // Discount codes
  if (/\b(apply|applies|use|uses|enter|enters|redeem)\b/.test(t) && /\b(code|coupon|promo|voucher|discount)\b/.test(t)) {
    const code = quoted ?? c.match(/\b([A-Z][A-Z0-9]{3,})\b/)?.[1] ?? (/\b(invalid|wrong|fake|bad)\b/.test(t) ? "FAKE50" : undefined);
    if (code) {
      ensure(ctx, "cart", c, out);
      out.push({ action: "fill", target: { by: "label", name: "Discount code" }, value: code, source: c });
      out.push({ action: "click", target: { by: "role", role: "button", name: "Apply" }, source: c });
      return out;
    }
  }

  // Checkout and ordering
  if (/\b(place|places|submit|submits|complete|completes)\b.*\border\b|\bpay\b/.test(t)) {
    ensure(ctx, "checkout", c, out);
    out.push({ action: "click", target: { by: "role", role: "button", name: "Place order" }, source: c });
    return out;
  }
  if (/\b(check ?out|checks out|proceed to checkout|go to checkout)\b/.test(t)) {
    ensure(ctx, "cart", c, out);
    out.push({ action: "click", target: { by: "role", role: "button", name: "Checkout" }, source: c });
    ctx.page = "checkout";
    return out;
  }

  // Generic form filling and clicking
  const fill = c.match(/\b(?:enter|enters|type|types|fill in|fills in|input)\s+["“]?(.+?)["”]?\s+(?:in|into|as)\s+(?:the\s+)?(.+?)(?:\s+field)?$/i) ?? c.match(/\bfill (?:in )?(?:the\s+)?(.+?)(?:\s+field)? with\s+["“]?(.+?)["”]?$/i);
  if (fill) {
    const isWith = /\bwith\b/i.test(c) && /\bfill\b/i.test(c);
    const [value, fieldText] = isWith ? [fill[2], fill[1]] : [fill[1], fill[2]];
    const field = fieldFrom(fieldText) ?? fieldText.replace(/^./, (x) => x.toUpperCase());
    return [{ action: "fill", target: { by: "label", name: field }, value, source: c }];
  }
  const click = c.match(/\b(?:click|clicks|press|presses|tap|taps|select|selects)\s+(?:on\s+)?(?:the\s+)?["“]?(.+?)["”]?(?:\s+(button|link))?$/i);
  if (click) {
    const name = click[1].replace(/^./, (x) => x.toUpperCase());
    return [{ action: "click", target: { by: "role", role: click[2]?.toLowerCase() === "link" ? "link" : "button", name }, source: c }];
  }
  return null;
}

/** Edge cases worth testing for the features a story touches, written as stories and parsed the same way. */
export const SUGGESTIONS: { when: RegExp; title: string; kind: Scenario["kind"]; story: string }[] = [
  { when: /\blog ?in|sign ?in/i, title: "Wrong password shows an error", kind: "negative", story: "Log in with a wrong password. See the error." },
  { when: /\blog ?in|sign ?in/i, title: "Empty email is rejected", kind: "negative", story: "Log in without an email. See the email required error." },
  { when: /\b(code|coupon|promo|voucher)\b/i, title: "Invalid discount code is rejected", kind: "negative", story: "Add the Trail Backpack to the cart. Apply an invalid code. See the code error. The total is $90.00." },
  { when: /\badd\b.*\bcart\b/i, title: "Removing the item empties the cart", kind: "edge", story: "Add the Water Bottle to the cart. Remove the Water Bottle. See that the cart is empty." },
  { when: /\bcheck ?out|order\b/i, title: "Checkout needs a logged-in user", kind: "edge", story: 'Add the Headlamp to the cart. Go to the cart page. See "Log in to check out".' },
];

export function storyToSteps(story: string): { steps: Step[]; unknown: string[] } {
  const ctx: Ctx = { loggedIn: false };
  const steps: Step[] = [];
  const unknown: string[] = [];
  for (const c of clauses(story)) {
    if (/^as an? \w+/i.test(c) && !/\b(log|add|apply|see|go|click)\b/i.test(c)) continue; // "As a shopper" preamble
    const s = parseClause(c, ctx);
    if (s) steps.push(...s);
    else unknown.push(c);
  }
  return { steps, unknown };
}

/** Rule-based generator: the story becomes the happy path; matching edge cases are added as extra scenarios. */
/** A first line like "Checkout with a discount code" is a title, not a step. */
export function splitTitle(story: string): { title?: string; body: string } {
  const lines = story.trim().split("\n");
  const first = lines[0].trim();
  const labelled = first.match(/^(story|feature|title|scenario)\s*:\s*(.+)$/i);
  if (labelled) return { title: labelled[2].replace(/[.:]$/, ""), body: lines.slice(1).join("\n") };
  const looksLikeStep = /^(given|when|then|and|as an?|i|the user|log|sign|add|go|open|visit|click|apply|enter|type|see|remove|place)\b/i.test(first) || /[.!?]$/.test(first);
  if (lines.length > 1 && first.length < 90 && !looksLikeStep) return { title: first.replace(/[.:]$/, ""), body: lines.slice(1).join("\n") };
  return { body: story };
}

export function generatePlan(story: string, includeSuggestions = true): Plan {
  const { title = "User story", body } = splitTitle(story);
  const main = storyToSteps(body);
  const scenarios: Scenario[] = [];
  if (main.steps.length) scenarios.push({ title: "Happy path: the story as written", kind: "happy", origin: "story", steps: main.steps });
  if (includeSuggestions) {
    for (const s of SUGGESTIONS) {
      if (!s.when.test(story)) continue;
      const parsed = storyToSteps(s.story);
      scenarios.push({ title: s.title, kind: s.kind, origin: "suggested", steps: parsed.steps });
    }
  }
  return { title, scenarios, unknown: main.unknown, mode: "rules" };
}
