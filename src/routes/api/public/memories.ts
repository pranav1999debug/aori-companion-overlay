import { createFileRoute } from "@tanstack/react-router";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { MemoriesInput, MemoriesPage } from "@/lib/api-schemas/aori";

const PAGE = 30;

export const Route = createFileRoute("/api/public/memories")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMemories",
        input: MemoriesInput,
        output: MemoriesPage,
        handler: async ({ input, supabase, userId }) => {
          let query = supabase
            .from("memory_vault")
            .select("id, image_url, description, location_label, captured_at")
            .eq("user_id", userId)
            .order("captured_at", { ascending: false })
            .order("id", { ascending: false })
            .limit(PAGE + 1);
          if (input.before) query = query.lt("captured_at", input.before);
          const { data, error } = await query;
          if (error) throw error;
          const rows = data.slice(0, PAGE);
          const last = rows[rows.length - 1];
          return {
            memories: rows.map((row) => ({
              id: row.id,
              imageUrl: row.image_url,
              description: row.description,
              place: row.location_label,
              capturedAt: new Date(row.captured_at).toISOString(),
            })),
            nextBefore: data.length > PAGE && last ? new Date(last.captured_at).toISOString() : null,
          };
        },
      }),
    ),
  },
});
