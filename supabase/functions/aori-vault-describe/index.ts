import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * Analyze an image (base64) and return a structured vault entry:
 * { description, tags[], faces[ {name?, description} ] }
 * Uses Gemini Flash via Lovable AI Gateway.
 */
const SYS = `You are Aori's vision indexer. Look at the image and return STRICT JSON only:
{
 "description": "1-2 sentence factual description of scene/objects/activity (no opinions, no roleplay).",
 "tags": ["lowercase","keywords","max 8"],
 "faces": [{"description":"short visual description of the person (e.g. young woman, short black hair, glasses, blue shirt)"}]
}
- If no people: faces = [].
- If unsure of a detail, omit it.
- Output JSON only, no markdown, no commentary.`;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const { image, mimeType = "image/jpeg" } = await req.json();
    const KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!KEY) throw new Error("LOVABLE_API_KEY missing");
    if (!image) throw new Error("image required");

    const r = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: SYS },
          { role: "user", content: [
            { type: "text", text: "Index this image for the memory vault." },
            { type: "image_url", image_url: { url: `data:${mimeType};base64,${image}` } },
          ]},
        ],
        max_tokens: 500,
        temperature: 0.2,
      }),
    });
    if (!r.ok) {
      const t = await r.text();
      console.error("describe gateway error", r.status, t);
      return new Response(JSON.stringify({ description: "", tags: [], faces: [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const j = await r.json();
    let raw = j.choices?.[0]?.message?.content || "{}";
    const m = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (m) raw = m[1];
    let parsed: any = {};
    try { parsed = JSON.parse(raw); } catch { parsed = { description: raw.slice(0, 300), tags: [], faces: [] }; }
    return new Response(JSON.stringify({
      description: parsed.description || "",
      tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 8) : [],
      faces: Array.isArray(parsed.faces) ? parsed.faces : [],
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("aori-vault-describe error", e);
    return new Response(JSON.stringify({ description: "", tags: [], faces: [], error: String(e) }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
