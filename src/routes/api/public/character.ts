import { createFileRoute } from "@tanstack/react-router";

import { apiDelete, apiError, apiGet, apiHandlers, apiPut } from "@/lib/api-route";
import { Character, CharacterUpdate } from "@/lib/api-schemas/aori";
import { listCharacterPictures } from "@/lib/character-pictures.server";

const COLUMNS = "id, character_name, character_personality, character_speaking_style, character_appearance, character_gender";

export const Route = createFileRoute("/api/public/character")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getCharacter",
        output: Character,
        handler: async ({ supabase, userId }) => {
          const [{ data, error }, pictures] = await Promise.all([
            supabase
              .from("user_profiles")
              .select(COLUMNS)
              .eq("user_id", userId)
              .order("created_at", { ascending: false })
              .limit(1)
              .maybeSingle(),
            listCharacterPictures(supabase, userId),
          ]);
          if (error) throw error;
          return {
            name: data?.character_name ?? "",
            personality: data?.character_personality ?? "",
            speakingStyle: data?.character_speaking_style ?? "",
            appearance: data?.character_appearance ?? "",
            gender: data?.character_gender ?? "female",
            pictures,
          };
        },
      }),
      apiPut({
        name: "saveCharacter",
        input: CharacterUpdate,
        output: Character,
        handler: async ({ input, supabase, userId }) => {
          const { data: current, error: readError } = await supabase
            .from("user_profiles")
            .select("id")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (readError) throw readError;
          if (!current) throw apiError(409, "Set your name in Settings first");
          const { data, error } = await supabase
            .from("user_profiles")
            .update({
              character_name: input.name || null,
              character_personality: input.personality || null,
              character_speaking_style: input.speakingStyle || null,
              character_appearance: input.appearance || null,
              character_gender: input.gender,
            })
            .eq("id", current.id)
            .select(COLUMNS)
            .single();
          if (error) throw error;
          return {
            name: data.character_name ?? "",
            personality: data.character_personality ?? "",
            speakingStyle: data.character_speaking_style ?? "",
            appearance: data.character_appearance ?? "",
            gender: data.character_gender ?? "female",
            pictures: await listCharacterPictures(supabase, userId),
          };
        },
      }),
      apiDelete({
        name: "resetCharacter",
        output: Character,
        handler: async ({ supabase, userId }) => {
          const { error } = await supabase
            .from("user_profiles")
            .update({
              character_name: null,
              character_personality: null,
              character_speaking_style: null,
              character_appearance: null,
              character_gender: "female",
            })
            .eq("user_id", userId);
          if (error) throw error;
          const { data: files } = await supabase.storage.from("character-avatars").list(userId);
          if (files?.length) {
            const { error: removeError } = await supabase.storage
              .from("character-avatars")
              .remove(files.map((file) => `${userId}/${file.name}`));
            if (removeError) throw removeError;
          }
          return { name: "", personality: "", speakingStyle: "", appearance: "", gender: "female", pictures: [] };
        },
      }),
    ),
  },
});
