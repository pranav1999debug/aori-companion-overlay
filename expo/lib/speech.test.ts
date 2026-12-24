import { expect, mock, test } from "bun:test";

mock.module("expo", () => ({ requireOptionalNativeModule: () => null }));
mock.module("react-native", () => ({ Platform: { OS: "android" } }));

const { bestTranscript } = await import("./speech");

test("prefers the Romanized alternative over Devanagari", () => {
  expect(bestTranscript([{ transcript: "क्या हाल है" }, { transcript: "kya haal hai" }])).toBe("kya haal hai");
});

test("returns nothing when nothing was heard", () => {
  expect(bestTranscript([])).toBe("");
});
