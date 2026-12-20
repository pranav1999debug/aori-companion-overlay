// Analyses an image (base64) and returns a structured memory-vault entry.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  image: z.string().min(1),
  mimeType: z.string().max(100).optional(),
});

type VaultDescription = {
  description: string;
  tags: string[];
  faces: { name?: string; description: string }[];
  error?: string;
};

const SYS = `You are Aori's vision indexer. Look at the image and return STRICT JSON only:
{
 "description": "1-2 sentence factual description of scene/objects/activity (no opinions, no roleplay).",
 "tags": ["lowercase","keywords","max 8"],
 "faces": [{"description":"short visual description of the person (e.g. young woman, short black hair, glasses, blue shirt)"}]
}
- If no people: faces = [].
- If unsure of a detail, omit it.
- Output JSON only, no markdown, no commentary.`;

export const aoriVaultDescribe = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data }): Promise<VaultDescription> => {
    try {
      const KEY = process.env["LOVABLE_API_KEY"];
      if (!KEY) throw new Error("LOVABLE_API_KEY missing");
      const mimeType = data.mimeType || "image/jpeg";

      const r = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-3.8-flash",
          messages: [
            { role: "system", content: SYS },
            {
              role: "user",
              content: [
                { type: "text", text: "Index this image for the memory vault." },
                { type: "image_url", image_url: { url: `data:${mimeType};base64,${data.image}` } },
              ],
            },
          ],
          max_tokens: 500,
          temperature: 0.2,
        }),
      });
      if (!r.ok) {
        console.error("describe gateway error", r.status, await r.text());
        return { description: "", tags: [], faces: [] };
      }
      const j: any = await r.json();
      let raw: string = j.choices?.[0]?.message?.content || "{}";
      const m = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (m?.[1]) raw = m[1];
      let parsed: any = {};
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = { description: raw.slice(0, 300), tags: [], faces: [] };
      }
      return {
        description: parsed.description || "",
        tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 8) : [],
        faces: Array.isArray(parsed.faces) ? parsed.faces : [],
      };
    } catch (e) {
      console.error("aori-vault-describe error", e);
      return { description: "", tags: [], faces: [], error: String(e) };
    }
  });
