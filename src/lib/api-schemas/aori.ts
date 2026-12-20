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
});

// `emotion` is free text on purpose: the phone falls back to her smirk for one it has no picture of.
export const ChatReply = z.object({ text: z.string(), emotion: z.string() });

export const Memory = z.object({
  id: z.uuid(),
  imageUrl: z.string(),
  description: z.string(),
  place: z.string().nullable(),
  capturedAt: z.iso.datetime({ offset: true }),
});

export const MemoriesInput = z.object({ before: z.iso.datetime({ offset: true }).optional() });
export const MemoriesPage = z.object({ memories: z.array(Memory), nextBefore: z.iso.datetime({ offset: true }).nullable() });
