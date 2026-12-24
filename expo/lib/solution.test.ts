import { expect, test } from "bun:test";

import { readableSolution } from "./solution";

test("turns worked notes into plain reading text", () => {
  expect(readableSolution("## Question 1\n$$2x + 6 = 14$$\nSo $x = \\frac{8}{2}$, **x = 4**")).toBe(
    "Question 1\n\n2x + 6 = 14\n\nSo x = (8)/(2), x = 4",
  );
});
