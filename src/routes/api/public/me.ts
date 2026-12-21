import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiGet, apiHandlers } from "@/lib/api-route";
import { Me } from "@/lib/api-schemas/aori";

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMe",
        output: Me,
        handler: async ({ supabase, userId, request }) => {
          const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
          const [{ data: profile, error }, { data: auth }] = await Promise.all([
            supabase
              .from("user_profiles")
              .select("name, character_name, affection_level")
              .eq("user_id", userId)
              .order("created_at", { ascending: false })
              .limit(1)
              .maybeSingle(),
            supabase.auth.getUser(token),
          ]);
          if (error) throw error;
          return {
            email: auth.user?.email ?? "",
            name: profile?.name ?? "",
            characterName: profile?.character_name || "Aori",
            affectionLevel: profile?.affection_level ?? 30,
          };
        },
      }),
      apiDelete({
        name: "deleteAccount",
        output: z.object({ deleted: z.boolean() }),
        handler: async ({ userId }) => {
          // Removing a sign-in needs the privileged client; it only ever touches the verified caller's own rows.
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const results = await Promise.all([
            supabaseAdmin.from("memory_vault").delete().eq("user_id", userId),
            supabaseAdmin.from("environment_memories").delete().eq("user_id", userId),
            supabaseAdmin.from("known_faces").delete().eq("user_id", userId),
            supabaseAdmin.from("user_contacts").delete().eq("user_id", userId),
            supabaseAdmin.from("user_google_tokens").delete().eq("user_id", userId),
            supabaseAdmin.from("user_api_keys").delete().eq("user_id", userId),
            supabaseAdmin.from("user_profiles").delete().eq("user_id", userId),
          ]);
          const failed = results.find((result) => result.error);
          if (failed?.error) throw failed.error;
          const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
          if (error) throw error;
          return { deleted: true };
        },
      }),
    ),
  },
});
