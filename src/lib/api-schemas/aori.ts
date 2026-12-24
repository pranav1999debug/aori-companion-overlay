import { z } from "zod/v4";

export const Me = z.object({
  email: z.string(),
  name: z.string(),
  characterName: z.string(),
  affectionLevel: z.number(),
});

export const ChatInput = z.object({
  message: z.string().trim().min(1).max(2000),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) }))
    .max(12)
    .optional(),
  localTime: z.string().max(80).optional(),
  timezone: z.string().max(80).optional(),
  // Where the phone is, when the person allowed it: lets her know the weather outside.
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

export const Video = z.object({ videoId: z.string(), title: z.string(), channel: z.string(), thumbnail: z.string() });

// `emotion` is free text on purpose: the phone falls back to her smirk for one it has no picture of.
export const ChatReply = z.object({
  text: z.string(),
  emotion: z.string(),
  /** Set when the message asked for a video or song; an empty list means only the search link is available. */
  youtube: z.object({ query: z.string(), searchUrl: z.string(), videos: z.array(Video) }).nullable().optional(),
  /** The Wikipedia article her answer drew on. */
  source: z.object({ title: z.string(), url: z.string() }).nullable().optional(),
  /** A short line such as "Kathmandu: rain, 21°C". */
  weather: z.string().nullable().optional(),
});

export const SpeakInput = z.object({ text: z.string().trim().min(1).max(1200) });
export const SpeakOutput = z.object({ audioBase64: z.string(), mimeType: z.string() });

export const SolveInput = z.object({
  imageBase64: z.string().min(100).max(950_000),
  mimeType: z.string().max(40).optional(),
  note: z.string().max(500).optional(),
});
export const SolveOutput = z.object({ text: z.string(), emotion: z.string(), solution: z.string().nullable() });

// Free text on purpose: the website may gain options the installed app does not know yet.
export const Settings = z.object({
  name: z.string(),
  personality: z.string(),
  boldness: z.string(),
  language: z.string(),
});
export const SettingsUpdate = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  personality: z.enum(["tsundere", "yandere", "deredere", "kuudere", "sadodere", "flirty"]).optional(),
  boldness: z.enum(["mild", "spicy", "hot", "unhinged"]).optional(),
  language: z.enum(["english", "multilingual", "hindi", "nepali", "japanese"]).optional(),
});

export const Character = z.object({
  name: z.string(),
  personality: z.string(),
  speakingStyle: z.string(),
  appearance: z.string(),
  gender: z.string(),
  /** Her own pictures, by expression; expressions without one use the built-in art. */
  pictures: z.array(z.object({ emotion: z.string(), url: z.string() })),
});
export const CharacterUpdate = z.object({
  name: z.string().trim().max(80),
  personality: z.string().trim().max(3000),
  speakingStyle: z.string().trim().max(3000),
  appearance: z.string().trim().max(2000),
  gender: z.enum(["female", "male"]),
});
export const CharacterLookupInput = z.object({ query: z.string().trim().min(2).max(120) });
export const CharacterLookup = z.object({
  name: z.string(),
  personality: z.string(),
  speakingStyle: z.string(),
  appearance: z.string(),
  gender: z.string(),
  series: z.string(),
});
export const CharacterPictureInput = z.object({ imageBase64: z.string().min(100).max(950_000) });

export const Memory = z.object({
  id: z.uuid(),
  imageUrl: z.string(),
  description: z.string(),
  place: z.string().nullable(),
  capturedAt: z.iso.datetime({ offset: true }),
});

export const MemoriesInput = z.object({ before: z.iso.datetime({ offset: true }).optional() });
export const MemoriesPage = z.object({ memories: z.array(Memory), nextBefore: z.iso.datetime({ offset: true }).nullable() });
