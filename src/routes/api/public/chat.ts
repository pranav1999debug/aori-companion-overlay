import { createFileRoute } from "@tanstack/react-router";

import { wikiTopic, youtubeQuery } from "@/lib/aori-context";
import { fetchWeather, fetchWikipedia, searchYoutube } from "@/lib/aori-context.server";
import { cleanAoriText, toAoriEmotion } from "@/lib/aori-reply";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { ChatInput, ChatReply } from "@/lib/api-schemas/aori";

export const Route = createFileRoute("/api/public/chat")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "sendMessage",
        input: ChatInput,
        output: ChatReply,
        handler: async ({ input, supabase, userId, request }) => {
          const url = process.env["SUPABASE_URL"];
          const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
          if (!url || !key) throw new Error("Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY");

          // Her personality, name and affection rules come from the same saved profile the website uses.
          const { data: profile, error } = await supabase
            .from("user_profiles")
            .select(
              "name, age, hobbies, profession, personality_type, personality_heat, aori_role, aori_age, language_style, affection_level, custom_traits, character_name, character_personality, character_speaking_style, character_appearance, character_gender",
            )
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (error) throw error;

          // Real-world context, looked up only when the message calls for it. Each lookup fails soft.
          const topic = wikiTopic(input.message);
          const wanted = youtubeQuery(input.message);
          const [weather, article, videos] = await Promise.all([
            input.latitude !== undefined && input.longitude !== undefined
              ? fetchWeather(input.latitude, input.longitude)
              : null,
            topic && !wanted ? fetchWikipedia(topic) : null,
            wanted ? searchYoutube(wanted, null, { url, key }) : null,
          ]);
          let said = input.message;
          if (article) {
            said += `\n\n(Real-world facts from Wikipedia about "${article.title}": ${article.extract} Answer from these facts, in your own voice.)`;
          }
          if (wanted) {
            said += `\n\n(The app is now showing the user YouTube results for "${wanted}" to tap. React to their pick in one or two short lines; do not say you cannot open YouTube.)`;
          }

          const response = await fetch(`${url}/functions/v1/aori-chat`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: key,
              Authorization: request.headers.get("Authorization") ?? `Bearer ${key}`,
            },
            body: JSON.stringify({
              messages: [...(input.history ?? []), { role: "user", content: said }],
              userProfile: profile ?? undefined,
              userLocalTime: input.localTime,
              userTimezone: input.timezone,
              ...(weather ? { weatherSummary: weather.summary, cityName: weather.city ?? undefined } : {}),
            }),
          });
          if (!response.ok) {
            console.error("aori-chat failed", response.status, (await response.text()).slice(0, 300));
            throw apiError(502, "Aori could not answer right now");
          }
          const reply: unknown = await response.json();
          const text = typeof reply === "object" && reply && "text" in reply ? String(reply.text ?? "") : "";
          const emotion = typeof reply === "object" && reply && "emotion" in reply ? reply.emotion : undefined;
          const cleaned = cleanAoriText(text);
          if (!cleaned) throw apiError(502, "Aori could not answer right now");
          const short = weather ? /now: (.*?) \(feels/.exec(weather.summary)?.[1] : undefined;
          return {
            text: cleaned,
            emotion: toAoriEmotion(emotion),
            youtube: wanted
              ? {
                  query: wanted,
                  searchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(wanted)}`,
                  videos: videos ?? [],
                }
              : null,
            source: article ? { title: article.title, url: article.url } : null,
            weather: short ? (weather?.city ? `${weather.city}: ${short}` : short) : null,
          };
        },
      }),
    ),
  },
});
