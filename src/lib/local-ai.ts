/**
 * Local AI service — DISABLED.
 * Heavy in-browser Transformers.js (captioner + object detector) was causing
 * severe lag on lower-end devices. All vision is now handled server-side via
 * snapshot uploads (catbox) + cloud chat model. These functions are kept as
 * no-op stubs so existing callers don't need to change.
 */

type LoadStatus = "idle" | "ready";

const state = {
  captionerStatus: "ready" as LoadStatus,
  detectorStatus: "ready" as LoadStatus,
  loadProgress: 100,
};

const listeners = new Set<(progress: number, status: string) => void>();

export function onLocalAIProgress(cb: (progress: number, status: string) => void) {
  listeners.add(cb);
  // Immediately notify "ready" so any progress UI clears.
  try { cb(100, "Local AI disabled (cloud only)"); } catch {}
  return () => { listeners.delete(cb); };
}

export async function initCaptioner(): Promise<void> { /* no-op */ }
export async function initDetector(): Promise<void> { /* no-op */ }
export async function initAllModels(): Promise<void> { /* no-op */ }

export function isReady(): boolean { return true; }
export function getLoadProgress(): number { return 100; }

export async function captionImage(_imageBase64: string): Promise<string> {
  return "";
}

export async function detectObjects(_imageBase64: string, _threshold = 0.7): Promise<Array<{ label: string; score: number }>> {
  return [];
}

export async function analyzeImage(_imageBase64: string): Promise<{
  caption: string;
  objects: Array<{ label: string; score: number }>;
  summary: string;
}> {
  return { caption: "", objects: [], summary: "" };
}

/** Lightweight canvas-based stylized "image" — pure 2D, no ML. Kept enabled. */
export async function generateImageLocal(prompt: string): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const colors = getPromptColors(prompt);
  const gradient = ctx.createLinearGradient(0, 0, 512, 512);
  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(0.5, colors[1]);
  gradient.addColorStop(1, colors[2]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.15})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = "bold 18px sans-serif";
  ctx.textAlign = "center";
  const words = prompt.split(" ");
  let line = "";
  let y = 220;
  for (const word of words) {
    const test = line + word + " ";
    if (ctx.measureText(test).width > 440) {
      ctx.fillText(line, 256, y);
      line = word + " ";
      y += 24;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, 256, y);

  ctx.font = "14px sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.fillText("🎨 Generated locally", 256, 490);

  return canvas.toDataURL("image/png");
}

function getPromptColors(prompt: string): [string, string, string] {
  const lower = prompt.toLowerCase();
  if (/sunset|warm|fire|red|orange/.test(lower)) return ["#ff6b35", "#e63946", "#ffb703"];
  if (/ocean|water|blue|sea|ice/.test(lower)) return ["#0077b6", "#00b4d8", "#90e0ef"];
  if (/forest|green|nature|tree/.test(lower)) return ["#2d6a4f", "#40916c", "#95d5b2"];
  if (/night|dark|space|galaxy/.test(lower)) return ["#0d1b2a", "#1b263b", "#415a77"];
  if (/pink|love|heart|sakura/.test(lower)) return ["#ff69b4", "#ff85c0", "#ffc2d1"];
  if (/gold|yellow|sun|bright/.test(lower)) return ["#ffd60a", "#ffb703", "#fb8500"];
  return ["#6c63ff", "#4361ee", "#7209b7"];
}
