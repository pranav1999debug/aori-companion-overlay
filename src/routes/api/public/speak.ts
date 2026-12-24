import { createFileRoute } from "@tanstack/react-router";

import { speakable } from "@/lib/aori-context";
import { backendAddress } from "@/lib/aori-context.server";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { SpeakInput, SpeakOutput } from "@/lib/api-schemas/aori";

export const Route = createFileRoute("/api/public/speak")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "speak",
        input: SpeakInput,
        output: SpeakOutput,
        handler: async ({ input, supabase, userId, request }) => {
          const { url, key } = backendAddress();
          const text = speakable(input.text).slice(0, 600);
          if (!text) throw apiError(422, "Nothing to say");
          // A custom character set to male speaks with the male voice, as on the website.
          const { data: profile } = await supabase
            .from("user_profiles")
            .select("character_gender")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          const response = await fetch(`${url}/functions/v1/aori-tts`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: key,
              Authorization: request.headers.get("Authorization") ?? `Bearer ${key}`,
            },
            body: JSON.stringify({ text, voice: profile?.character_gender === "male" ? "male" : "female" }),
          });
          if (!response.ok) {
            console.error("aori-tts failed", response.status, (await response.text()).slice(0, 300));
            throw apiError(502, "Aori's voice is not available right now");
          }
          const body: unknown = await response.json();
          const audio = typeof body === "object" && body && "audio" in body && typeof body.audio === "string" ? body.audio : "";
          if (!audio) throw apiError(502, "Aori's voice is not available right now");
          return { audioBase64: audio, mimeType: "audio/wav" };
        },
      }),
    ),
  },
});
