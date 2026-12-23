import { describe, expect, it } from "vitest";

import { describeWeather, speakable, wikiTopic, youtubeQuery } from "./aori-context";

describe("wikiTopic", () => {
  it("picks the subject of a real-world question", () => {
    expect(wikiTopic("Who is Albert Einstein?")).toBe("Albert Einstein");
    expect(wikiTopic("what is the Eiffel Tower")).toBe("Eiffel Tower");
    expect(wikiTopic("Aori, tell me about Mount Everest")).toBe("Mount Everest");
  });
  it("leaves small talk alone", () => {
    expect(wikiTopic("what is your name?")).toBeNull();
    expect(wikiTopic("what is the time")).toBeNull();
    expect(wikiTopic("who are you")).toBeNull();
    expect(wikiTopic("good morning")).toBeNull();
  });
});

describe("youtubeQuery", () => {
  it("finds what to play", () => {
    expect(youtubeQuery("play Baby by Justin Bieber on YouTube")).toBe("Baby by Justin Bieber");
    expect(youtubeQuery("Hey Aori, play some lofi beats")).toBe("lofi beats");
    expect(youtubeQuery("search youtube for cooking momo")).toBe("cooking momo");
  });
  it("ignores messages that ask for no video", () => {
    expect(youtubeQuery("play with me")).toBeNull();
    expect(youtubeQuery("I like to play football on weekends")).toBeNull();
    expect(youtubeQuery("how was your day")).toBeNull();
  });
});

describe("describeWeather", () => {
  it("writes the line Aori is told", () => {
    expect(
      describeWeather({ temperature: 21.4, feelsLike: 19.8, code: 63, isDay: false, wind: 12.2, humidity: 80, rain: 1.5 }),
    ).toBe("Outside weather right now: rain, 21°C (feels like 20°C), wind 12 km/h, nighttime. humidity 80%, rain 1.5mm.");
  });
});

describe("speakable", () => {
  it("drops stage directions and emoji", () => {
    expect(speakable("*crosses arms* Hmph~ fine 😤, I'll help.")).toBe("Hmph fine , I'll help.");
  });
});
