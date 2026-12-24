import { createFileRoute } from "@tanstack/react-router";

import { apiError, apiGet, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";
import { Settings, SettingsUpdate } from "@/lib/api-schemas/aori";

const COLUMNS = "id, name, personality_type, personality_heat, language_style";

type Row = {
  name: string;
  personality_type: string | null;
  personality_heat: string | null;
  language_style: string | null;
};

const toSettings = (row: Row | null) => ({
  name: row?.name ?? "",
  personality: row?.personality_type ?? "tsundere",
  boldness: row?.personality_heat ?? "mild",
  language: row?.language_style ?? "multilingual",
});

export const Route = createFileRoute("/api/public/settings")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getSettings",
        output: Settings,
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("user_profiles")
            .select(COLUMNS)
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (error) throw error;
          return toSettings(data);
        },
      }),
      apiPatch({
        name: "updateSettings",
        input: SettingsUpdate,
        output: Settings,
        handler: async ({ input, supabase, userId }) => {
          const { data: current, error: readError } = await supabase
            .from("user_profiles")
            .select("id")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (readError) throw readError;
          const changes = withoutUndefined({
            name: input.name,
            personality_type: input.personality,
            personality_heat: input.boldness,
            language_style: input.language,
          });
          if (current) {
            const { data, error } = await supabase
              .from("user_profiles")
              .update(changes)
              .eq("id", current.id)
              .select(COLUMNS)
              .single();
            if (error) throw error;
            return toSettings(data);
          }
          // Someone who signed up on the phone has no profile yet: their first save creates it.
          if (!input.name) throw apiError(422, "Tell Aori your name first");
          const { data, error } = await supabase
            .from("user_profiles")
            .insert({ ...changes, name: input.name, user_id: userId, device_id: `phone-${userId}` })
            .select(COLUMNS)
            .single();
          if (error) throw error;
          return toSettings(data);
        },
      }),
    ),
  },
});
