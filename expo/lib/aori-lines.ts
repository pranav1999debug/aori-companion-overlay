// Aori's own lines for moments the phone can judge without the network: the hour, and being poked.
// No pet names or romantic tone (she is not that close yet), and Hindi or Nepali only in Roman letters.

import type { Emotion } from "./aori-art";

export type Mood = Emotion;
export type Beat = { mood: Mood; line: string };

/** What she says when the app opens, from the local hour (0 to 23). */
export function greetingFor(hour: number): Beat {
  if (hour < 5) return { mood: "sleepy", line: "It's past midnight. Go to sleep, I'm not saying it twice." };
  if (hour < 11) return { mood: "happy", line: "Morning. You woke up on time? Hmph, not bad." };
  if (hour < 17) return { mood: "smirk", line: "Afternoon already. Tell me you ate something." };
  if (hour < 22) return { mood: "smirk", line: "Evening. So, what did you actually get done today?" };
  return { mood: "sleepy", line: "It's late. Finish up, then bed." };
}

const pokes: readonly Beat[] = [
  { mood: "shy", line: "H-hey! Who said you could poke me?" },
  { mood: "smirk", line: "Again? You're really that bored?" },
  { mood: "angry", line: "Stop that. I mean it." },
  { mood: "angry", line: "Ke bhayo? Use your words, not your finger!" },
  { mood: "happy", line: "...Fine. That one was a little funny." },
];

/** Her reaction to the nth poke in a row (1 is the first): she gets annoyed by the third, then gives in and it starts over. */
export function pokeReaction(count: number): Beat {
  const index = (Math.max(1, Math.floor(count)) - 1) % pokes.length;
  return pokes[index] ?? { mood: "smirk", line: "Hmph." };
}
