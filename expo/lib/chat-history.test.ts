import { expect, test } from "bun:test";

import { HISTORY_TURNS, nextHistory, parseHistory, type Turn } from "./chat-history";

test("she is told only the most recent turns", () => {
  let history: Turn[] = [];
  for (let i = 0; i < 10; i++) history = nextHistory(history, `q${i}`, `a${i}`);
  expect(history).toHaveLength(HISTORY_TURNS);
  expect(history.at(-1)).toEqual({ role: "assistant", content: "a9" });
  expect(history[0]).toEqual({ role: "user", content: "q4" });
});

test("a damaged stored history starts the conversation fresh", () => {
  expect(parseHistory("not json")).toEqual([]);
  expect(parseHistory('[{"role":"user","content":"hi"},{"role":"x"}]')).toEqual([{ role: "user", content: "hi" }]);
});
