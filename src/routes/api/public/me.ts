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
          // The token is already verified by the route helper; its payload carries the caller's email.
          const payload = request.headers.get("Authorization")?.split(".")[1] ?? "";
          let email = "";
          try {
            const claims: unknown = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
            if (typeof claims === "object" && claims && "email" in claims && typeof claims.email === "string") {
              email = claims.email;
            }
          } catch {
            // An unreadable payload leaves the email blank.
          }
          const { data: profile, error } = await supabase
            .from("user_profiles")
            .select("name, character_name, affection_level")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (error) throw error;
          return {
            email,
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
