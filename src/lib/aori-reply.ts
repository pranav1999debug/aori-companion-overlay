// Turns what the chat service returns into what a screen may show: no generated metadata tags, no leading emotion tag.
const EMOTIONS = [
  "smirk", "shock", "excited", "angry", "happy", "proud", "shy", "sad",
  "thinking", "love", "confused", "sleepy", "jealous", "embarrassed",
] as const;

export type AoriEmotion = (typeof EMOTIONS)[number];

export function cleanAoriText(text: string): string {
  return text
    .replace(/<suggested_actions>[\s\S]*?<\/suggested_actions>/gi, "")
    .replace(/<image_prompt>[\s\S]*?<\/(image_prompt|image)>/gi, "")
    .replace(/<image>[\s\S]*?<\/image>/gi, "")
    .replace(/<(image_prompt|image|suggested_actions)>[^<]*$/gi, "")
    .replace(/^\s*\[[a-z]+\]\s*/i, "")
    .trim();
}

export function toAoriEmotion(value: unknown): AoriEmotion {
  return EMOTIONS.find((emotion) => emotion === value) ?? "smirk";
}
