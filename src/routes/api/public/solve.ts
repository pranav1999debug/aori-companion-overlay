import { createFileRoute } from "@tanstack/react-router";

import { backendAddress } from "@/lib/aori-context.server";
import { cleanAoriText, toAoriEmotion } from "@/lib/aori-reply";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { SolveInput, SolveOutput } from "@/lib/api-schemas/aori";

export const Route = createFileRoute("/api/public/solve")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "solveQuestion",
        input: SolveInput,
        output: SolveOutput,
        handler: async ({ input, request }) => {
          const { url, key } = backendAddress();
          const response = await fetch(`${url}/functions/v1/aori-image-analyze`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: key,
              Authorization: request.headers.get("Authorization") ?? `Bearer ${key}`,
            },
            body: JSON.stringify({
              image: input.imageBase64,
              mimeType: input.mimeType ?? "image/jpeg",
              ...(input.note ? { userMessage: input.note } : {}),
            }),
          });
          if (!response.ok) {
            console.error("aori-image-analyze failed", response.status, (await response.text()).slice(0, 300));
            throw apiError(502, "Aori could not read that picture right now");
          }
          const body: unknown = await response.json();
          const read = (name: string) =>
            typeof body === "object" && body && name in body ? (body as Record<string, unknown>)[name] : undefined;
          const text = cleanAoriText(String(read("text") ?? ""));
          if (!text) throw apiError(502, "Aori could not read that picture right now");
          const solution = read("solutionMarkdown");
          return {
            text,
            emotion: toAoriEmotion(read("emotion")),
            solution: typeof solution === "string" && solution.trim() ? solution : null,
          };
        },
      }),
    ),
  },
});
