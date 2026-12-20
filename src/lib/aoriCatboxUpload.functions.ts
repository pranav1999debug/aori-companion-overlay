// Catbox.moe image upload proxy: base64 image -> hosted URL.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  image: z.string().min(1),
  filename: z.string().max(200).optional(),
});

function base64ToBlob(b64: string, mime = "image/jpeg"): Blob {
  const clean = b64.includes(",") ? (b64.split(",")[1] ?? "") : b64;
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export const aoriCatboxUpload = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data }): Promise<{ url: string }> => {
    const userhash = process.env["CATBOX_USERHASH"] || "";
    const fd = new FormData();
    fd.append("reqtype", "fileupload");
    if (userhash) fd.append("userhash", userhash);
    fd.append("fileToUpload", base64ToBlob(data.image), data.filename || `aori-${Date.now()}.jpg`);

    const r = await fetch("https://catbox.moe/user/api.php", { method: "POST", body: fd });
    const text = (await r.text()).trim();
    if (!r.ok || !text.startsWith("https://")) {
      console.error("aori-catbox-upload error:", r.status, text);
      throw new Error("Catbox upload failed");
    }
    return { url: text };
  });
