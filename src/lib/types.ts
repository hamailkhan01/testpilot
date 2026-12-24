export type Action = "goto" | "fill" | "click" | "expectText" | "expectVisible" | "expectUrl";

export interface Target {
  by: "label" | "role" | "testid" | "text";
  name: string;
  role?: "button" | "link";
}

export interface Step {
  action: Action;
  target?: Target;
  value?: string;
  /** The words from the story this step came from. */
  source: string;
}

export interface Scenario {
  title: string;
  kind: "happy" | "negative" | "edge";
  origin: "story" | "suggested";
  steps: Step[];
}

export interface Plan {
  title: string;
  scenarios: Scenario[];
  /** Parts of the story that couldn't be turned into steps, so the user can rephrase them. */
  unknown: string[];
  mode: "rules" | "anthropic" | "openai";
}
