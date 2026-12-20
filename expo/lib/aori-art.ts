// Aori's pictures: one figure and one scene per emotion the chat can answer with.
export const emotions = [
  "smirk", "happy", "sleepy", "angry", "shy", "confused", "embarrassed",
  "excited", "jealous", "love", "proud", "sad", "shock", "thinking",
] as const;

export type Emotion = (typeof emotions)[number];

/** The emotion to draw for what the chat answered; her smirk when it names one she has no picture of. */
export function emotionOf(value: string): Emotion {
  return emotions.find((emotion) => emotion === value) ?? "smirk";
}

export const figures: Record<Emotion, number> = {
  smirk: require("../assets/aori/smirk.png"),
  happy: require("../assets/aori/happy.png"),
  sleepy: require("../assets/aori/sleepy.png"),
  angry: require("../assets/aori/angry.png"),
  shy: require("../assets/aori/shy.png"),
  confused: require("../assets/aori/confused.png"),
  embarrassed: require("../assets/aori/embarrassed.png"),
  excited: require("../assets/aori/excited.png"),
  jealous: require("../assets/aori/jealous.png"),
  love: require("../assets/aori/love.png"),
  proud: require("../assets/aori/proud.png"),
  sad: require("../assets/aori/sad.png"),
  shock: require("../assets/aori/shock.png"),
  thinking: require("../assets/aori/thinking.png"),
};

export const scenes: Record<Emotion, number> = {
  smirk: require("../assets/aori/scene-smirk.jpg"),
  happy: require("../assets/aori/scene-happy.jpg"),
  sleepy: require("../assets/aori/scene-sleepy.jpg"),
  angry: require("../assets/aori/scene-angry.jpg"),
  shy: require("../assets/aori/scene-shy.jpg"),
  confused: require("../assets/aori/scene-confused.jpg"),
  embarrassed: require("../assets/aori/scene-embarrassed.jpg"),
  excited: require("../assets/aori/scene-excited.jpg"),
  jealous: require("../assets/aori/scene-jealous.jpg"),
  love: require("../assets/aori/scene-love.jpg"),
  proud: require("../assets/aori/scene-proud.jpg"),
  sad: require("../assets/aori/scene-sad.jpg"),
  shock: require("../assets/aori/scene-shock.jpg"),
  thinking: require("../assets/aori/scene-thinking.jpg"),
};
