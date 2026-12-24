import { createFileRoute } from "@tanstack/react-router";

import { apiHandlers, apiPut } from "@/lib/api-route";
import { Character, CharacterPictureInput } from "@/lib/api-schemas/aori";
import { listCharacterPictures } from "@/lib/character-pictures.server";

export const Route = createFileRoute("/api/public/character/picture")({
  server: {
    handlers: apiHandlers(
      apiPut({
        name: "setCharacterPicture",
        input: CharacterPictureInput,
        output: Character.pick({ pictures: true }),
        handler: async ({ input, supabase, userId }) => {
          const bytes = Uint8Array.from(atob(input.imageBase64), (char) => char.charCodeAt(0));
          // Her everyday look is the "smirk" picture; the website reads the same file.
          const { data: files } = await supabase.storage.from("character-avatars").list(userId, { search: "smirk" });
          const stale = (files ?? []).filter((file) => file.name !== "smirk.jpg").map((file) => `${userId}/${file.name}`);
          if (stale.length) await supabase.storage.from("character-avatars").remove(stale);
          const { error } = await supabase.storage
            .from("character-avatars")
            .upload(`${userId}/smirk.jpg`, bytes, { contentType: "image/jpeg", upsert: true });
          if (error) throw error;
          return { pictures: await listCharacterPictures(supabase, userId) };
        },
      }),
    ),
  },
});
