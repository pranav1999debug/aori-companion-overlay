import { createFileRoute } from "@tanstack/react-router";

import { cleanAoriText, toAoriEmotion } from "@/lib/aori-reply";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { ChatInput, ChatReply } from "@/lib/api-schemas/aori";

export const Route = createFileRoute("/api/public/chat")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "sendMessage",
        input: ChatInput,
        output: ChatReply,
        handler: async ({ input, supabase, userId, request }) => {
          const url = process.env["SUPABASE_URL"];
          const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
          if (!url || !key) throw new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY");

          // Her personality, name and affection rules come from the same saved profile the website uses.
          const { data: profile, error } = await supabase
            .from("user_profiles")
            .select(
              "name, age, hobbies, profession, personality_type, personality_heat, aori_role, aori_age, language_style, affection_level, custom_traits, character_name, character_personality, character_speaking_style, character_appearance, character_gender",
            )
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (error) throw error;

          const response = await fetch(`${url}/functions/v1/aori-chat`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: key,
              Authorization: request.headers.get("Authorization") ?? `Bearer ${key}`,
            },
            body: JSON.stringify({
              messages: [...(input.history ?? []), { role: "user", content: input.message }],
              userProfile: profile ?? undefined,
              userLocalTime: input.localTime,
              userTimezone: input.timezone,
            }),
          });
          if (!response.ok) {
            console.error("aori-chat failed", response.status, (await response.text()).slice(0, 300));
            throw apiError(502, "Aori could not answer right now");
          }
          const reply: unknown = await response.json();
          const text = typeof reply === "object" && reply && "text" in reply ? String(reply.text ?? "") : "";
          const emotion = typeof reply === "object" && reply && "emotion" in reply ? reply.emotion : undefined;
          const cleaned = cleanAoriText(text);
          if (!cleaned) throw apiError(502, "Aori could not answer right now");
          return { text: cleaned, emotion: toAoriEmotion(emotion) };
        },
      }),
    ),
  },
});
