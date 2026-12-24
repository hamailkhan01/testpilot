# TestPilot: from user story to running tests

Write a user story or acceptance criteria in plain English. TestPilot turns it into a test plan, **adds the edge cases a careful QA engineer would add**, generates readable **Playwright** code and **runs it live** in your browser against a demo app. Switch on a planted bug and watch which test catches it.

**Live demo:** https://testpilot-coral.vercel.app 
> Portfolio project. DemoShop (the app under test) is part of this repo.

![A planted bug caught by the generated tests](docs/screenshots/bug-caught.png)

## What it does

1. **Story in**, in plain English or Given/When/Then:
   > As a shopper, I log in with valid details, add the Trail Backpack to my cart, apply the code SAVE10 and see a total of $81.00. Then I check out and place the order.
2. **Test plan out:** the story becomes the happy path, with implicit navigation filled in (for example, "apply the code" opens the cart first). Matching edge cases are added: wrong password, empty email, invalid code, removing the last item, checkout without login.
3. **Playwright code:** one `test()` per scenario, user-facing locators (`getByLabel`, `getByRole`, `getByTestId`), the story sentence as a comment above its steps. Copy it or download a `.spec.ts`.
4. **Run it live:** an in-browser runner executes each step inside the app, highlights the element it touches and reports failures in plain language, e.g. *Expected cart-total to read "$81.00" but it reads "$90.00"*.
5. **Planted bugs:** "discount not subtracted" is caught by the happy path; "any password accepted" is caught only by the *suggested* wrong-password test, which shows why edge cases matter.

Parts of a story that can't be tested are **listed, not silently dropped**.

| Test plan | Generated code |
|---|---|
| ![Plan](docs/screenshots/plan.png) | ![Code](docs/screenshots/code.png) |

## Proof the generated code works

`npm run export:specs` writes the code TestPilot generates for the example stories to `tests/generated/`. CI checks those files are current (`git diff --exit-code`) and runs them with real Playwright against DemoShop on every push. While building this, the generated tests found a real bug in DemoShop (the header cart counter didn't update without a reload), which was then fixed.

## API

`POST /api/v1/generate` with `{ "story": "...", "includeSuggestions": true }` returns `{ data: { plan, code } }`. It returns 400 for an empty or too-short story, and 422 when nothing in the story is testable (with tips).

## AI mode (optional)

With `ANTHROPIC_API_KEY` or `OPENAI_API_KEY`, the story is converted by an LLM using an **app map** (pages, field labels, buttons, test ids). The output is schema-checked, and any step that points at something not in the app map is rejected, so the model can't invent selectors. On any failure TestPilot falls back to the rule-based parser.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000/studio
```

## Quality

| Check | What it covers |
|---|---|
| Unit tests (Vitest, 16) | Clause splitting (quotes, Given/When/Then), macros like "log in with valid details", implicit navigation, quantities, totals and counts, unknown parts, edge-case suggestions, code generation and escaping, AI grounding (invented selectors rejected), API validation |
| End-to-end, app (Playwright, 4) | Generate, read the code, run all green; discount bug caught with the exact message; login bug caught by the suggested edge case; untestable stories handled |
| End-to-end, generated (Playwright, 11) | The generated code itself, run against DemoShop |
| CI (GitHub Actions) | Lint, typecheck, unit tests, generated-code freshness, build, all e2e on every push |

## Project structure

```
src/lib/parser.ts     Story -> clauses -> steps (with page tracking and macros), edge-case suggestions
src/lib/codegen.ts    Steps -> Playwright TypeScript
src/lib/runner.ts     In-browser runner (iframe, Playwright-like locators, retries, readable failures)
src/lib/ai.ts         Optional LLM generation with app-map grounding
src/lib/app-map.ts    What TestPilot knows about the app under test
src/app/sandbox/      DemoShop: the app under test, with switchable planted bugs
src/app/studio/       The Studio UI
tests/generated/      Generated Playwright specs (run in CI)
```

## Limits

The rule-based parser understands the DemoShop vocabulary (log in, add to cart, apply a code, totals, checkout, plus generic "enter X into Y" and "click Z"). Testing a different app means describing its screens in `app-map.ts` or using the AI mode.

## Tech

Next.js 15, React 19, TypeScript, Tailwind CSS 4, Zod, Playwright, Vitest, GitHub Actions.

---

Built by [Hamail Aslam Khan](https://github.com/hamailkhan01).
