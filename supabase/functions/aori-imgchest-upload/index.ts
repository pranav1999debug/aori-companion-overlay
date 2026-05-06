import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * Uploads a base64 image to ImgChest as Aori's persistent memory vault host.
 * Body: { image: base64 (no data: prefix), filename?: string, title?: string }
 * Returns: { url, id, thumb }
 */
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const apiKey = Deno.env.get("IMGCHEST_API_KEY");
    if (!apiKey) throw new Error("IMGCHEST_API_KEY not configured");

    const { image, filename = `aori-${Date.now()}.jpg`, title } = await req.json();
    if (!image || typeof image !== "string") {
      return new Response(JSON.stringify({ error: "image (base64) required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Convert base64 -> Blob
    const bin = Uint8Array.from(atob(image), (c) => c.charCodeAt(0));
    const blob = new Blob([bin], { type: "image/jpeg" });

    const form = new FormData();
    form.append("images[]", blob, filename);
    form.append("privacy", "hidden");
    if (title) form.append("title", title);

    const res = await fetch("https://api.imgchest.com/v1/post", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });
    const text = await res.text();
    if (!res.ok) {
      console.error("imgchest error", res.status, text);
      return new Response(JSON.stringify({ error: "Upload failed", status: res.status, detail: text }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    let json: any = {};
    try { json = JSON.parse(text); } catch {}
    const post = json?.data;
    const img = post?.images?.[0];
    const url = img?.link || (post?.id ? `https://imgchest.com/p/${post.id}` : null);
    const id = img?.id || post?.id || null;
    if (!url) {
      return new Response(JSON.stringify({ error: "No URL in response", raw: json }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ url, id, thumb: url, postId: post?.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("aori-imgchest-upload error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
