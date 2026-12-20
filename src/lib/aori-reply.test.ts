import { describe, expect, it } from "vitest";

import { cleanAoriText, toAoriEmotion } from "./aori-reply";

describe("Aori's reply as shown to the user", () => {
  it("strips generated metadata tags", () => {
    expect(cleanAoriText("Hmph, fine~ <image_prompt>a girl pouting</image_prompt>")).toBe("Hmph, fine~");
    expect(cleanAoriText("Look! <image>x</image> <suggested_actions>a|b</suggested_actions>")).toBe("Look!");
    expect(cleanAoriText("Wait <image_prompt>cut off")).toBe("Wait");
  });
  it("drops a leading emotion tag", () => {
    expect(cleanAoriText("[smirk] Baka~")).toBe("Baka~");
  });
  it("falls back to smirk for an emotion she does not have", () => {
    expect(toAoriEmotion("furious")).toBe("smirk");
    expect(toAoriEmotion("jealous")).toBe("jealous");
  });
});
