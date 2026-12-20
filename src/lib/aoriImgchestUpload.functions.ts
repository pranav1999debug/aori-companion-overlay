// Uploads a base64 image (no data: prefix) to ImgChest, Aori's memory vault host.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  image: z.string().min(1),
  filename: z.string().max(200).optional(),
  title: z.string().max(200).optional(),
});

export const aoriImgchestUpload = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(
    async ({ data }): Promise<{ url: string; id: string | null; thumb: string; postId: string | null }> => {
      const apiKey = process.env["IMGCHEST_API_KEY"];
      if (!apiKey) throw new Error("IMGCHEST_API_KEY not configured");

      const bin = Uint8Array.from(atob(data.image), (c) => c.charCodeAt(0));
      const blob = new Blob([bin], { type: "image/jpeg" });

      const form = new FormData();
      form.append("images[]", blob, data.filename || `aori-${Date.now()}.jpg`);
      form.append("privacy", "hidden");
      if (data.title) form.append("title", data.title);

      const res = await fetch("https://api.imgchest.com/v1/post", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}` },
        body: form,
      });
      const text = await res.text();
      if (!res.ok) {
        console.error("imgchest error", res.status, text);
        throw new Error("Upload failed");
      }
      let json: any = {};
      try {
        json = JSON.parse(text);
      } catch {
        // non-JSON body: handled by the missing-URL check below
      }
      const post = json?.data;
      const img = post?.images?.[0];
      const url: string | null = img?.link || (post?.id ? `https://imgchest.com/p/${post.id}` : null);
      if (!url) throw new Error("No URL in response");
      return { url, id: img?.id || post?.id || null, thumb: url, postId: post?.id ?? null };
    },
  );
