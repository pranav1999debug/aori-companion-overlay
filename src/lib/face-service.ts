/**
 * Face service — DISABLED.
 * face-api.js (TinyFaceDetector + landmarks + recognition + expressions) was
 * running on every frame and is a major cause of lag on lower-end devices.
 * All face work now goes through the cloud (aori-luxand for identity).
 * Kept as no-op stubs so existing call sites continue to compile/run.
 *
 * NOTE: This disables local eye-tracking / head-tracking and local expression
 * detection. If those are needed again, re-enable behind a user setting.
 */

let modelsLoaded = true; // Pretend ready so nothing waits.

export async function loadFaceModels(): Promise<void> { /* no-op */ }
export function isModelsLoaded(): boolean { return modelsLoaded; }

export interface FaceDetection {
  descriptor: Float32Array;
  expressions: Record<string, number>;
  dominantExpression: string;
  landmarks: any;
  box: { x: number; y: number; width: number; height: number };
}

export async function detectFaces(
  _input: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement
): Promise<FaceDetection[]> {
  return [];
}

export function matchFace(
  _descriptor: Float32Array,
  _knownFaces: Array<{ name: string; descriptor: Float32Array }>,
  _threshold = 0.6
): { name: string; distance: number } | null {
  return null;
}

export function expressionToAoriEmotion(expression: string): string {
  const map: Record<string, string> = {
    happy: "happy",
    sad: "sad",
    angry: "angry",
    fearful: "shock",
    disgusted: "angry",
    surprised: "shock",
    neutral: "smirk",
  };
  return map[expression] || "smirk";
}

export function getFacePosition(
  box: { x: number; y: number; width: number; height: number },
  frameWidth: number,
  frameHeight: number
): { x: number; y: number } {
  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;
  return {
    x: (centerX / frameWidth - 0.5) * 2,
    y: (centerY / frameHeight - 0.5) * 2,
  };
}

export function describeFace(detection: FaceDetection): string {
  const { dominantExpression, box } = detection;
  return `Face: ${dominantExpression}, ${Math.round(box.width)}x${Math.round(box.height)}px.`;
}
