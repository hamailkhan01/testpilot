/**
 * Writes the Playwright code TestPilot generates for every example story to tests/generated/.
 * CI then runs those files with real Playwright: proof that the generated code works, not just looks right.
 *   npm run export:specs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { toPlaywright } from "../src/lib/codegen";
import { EXAMPLES } from "../src/lib/examples";
import { generatePlan } from "../src/lib/parser";

mkdirSync("tests/generated", { recursive: true });
for (const ex of EXAMPLES) {
  const file = `tests/generated/${ex.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.spec.ts`;
  writeFileSync(file, toPlaywright(generatePlan(ex.story)));
  console.log(`wrote ${file}`);
}
