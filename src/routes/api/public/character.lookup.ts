import { createFileRoute } from "@tanstack/react-router";

import { backendAddress } from "@/lib/aori-context.server";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { CharacterLookup, CharacterLookupInput } from "@/lib/api-schemas/aori";

export const Route = createFileRoute("/api/public/character/lookup")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "lookupCharacter",
        input: CharacterLookupInput,
        output: CharacterLookup,
        handler: async ({ input, request }) => {
          const { url, key } = backendAddress();
          const response = await fetch(`${url}/functions/v1/aori-character-lookup`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: key,
              Authorization: request.headers.get("Authorization") ?? `Bearer ${key}`,
            },
            body: JSON.stringify({ characterQuery: input.query }),
          });
          const body: unknown = response.ok ? await response.json() : null;
          const found = typeof body === "object" && body && "character" in body ? body.character : null;
          if (typeof found !== "object" || !found) throw apiError(502, "That character could not be looked up");
          const read = (name: string) => {
            const value = (found as Record<string, unknown>)[name];
            return typeof value === "string" ? value : "";
          };
          if (!read("character_name")) throw apiError(404, "No character found by that name");
          return {
            name: read("character_name"),
            personality: read("character_personality"),
            speakingStyle: read("character_speaking_style"),
            appearance: read("character_appearance"),
            gender: read("character_gender") === "male" ? "male" : "female",
            series: read("series"),
          };
        },
      }),
    ),
  },
});
