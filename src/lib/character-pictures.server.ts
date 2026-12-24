// The pictures someone uploaded for their own character, one per expression, in the same place the website keeps them.
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

export async function listCharacterPictures(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<{ emotion: string; url: string }[]> {
  const { data: files, error } = await supabase.storage.from("character-avatars").list(userId);
  if (error) throw error;
  return (files ?? [])
    .filter((file) => /\.(png|jpe?g|webp)$/i.test(file.name))
    .map((file) => {
      const { data } = supabase.storage.from("character-avatars").getPublicUrl(`${userId}/${file.name}`);
      return {
        emotion: file.name.replace(/\.[^.]+$/, ""),
        url: `${data.publicUrl}?t=${encodeURIComponent(file.updated_at ?? "")}`,
      };
    });
}
