import { expect, test } from "bun:test";

import { greetingFor, pokeReaction } from "./aori-lines";

test("she is sleepy and sends you to bed after midnight", () => {
  expect(greetingFor(1).mood).toBe("sleepy");
  expect(greetingFor(1).line).toContain("midnight");
  expect(greetingFor(9).mood).toBe("happy");
});

test("she is annoyed by the third poke in a row, then gives in and starts over", () => {
  expect(pokeReaction(1).mood).toBe("shy");
  expect(pokeReaction(3).mood).toBe("angry");
  expect(pokeReaction(5).mood).toBe("happy");
  expect(pokeReaction(6)).toEqual(pokeReaction(1));
});
