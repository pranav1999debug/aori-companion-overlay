import { Manipulator, Picker } from "./device";

export type PhotoResult = { base64: string } | { problem: "unavailable" | "denied" | "cancelled" | "failed" };

/** Takes or picks one photo and shrinks it to a size Aori can be sent. */
export async function getPhoto(from: "camera" | "library"): Promise<PhotoResult> {
  if (!Picker || !Manipulator) return { problem: "unavailable" };
  try {
    if (from === "camera") {
      const permission = await Picker.requestCameraPermissionsAsync();
      if (!permission.granted) return { problem: "denied" };
    }
    const options = { mediaTypes: ["images" as const], quality: 0.8 };
    const picked = from === "camera" ? await Picker.launchCameraAsync(options) : await Picker.launchImageLibraryAsync(options);
    const asset = picked.canceled ? undefined : picked.assets[0];
    if (!asset) return { problem: "cancelled" };
    const wide = asset.width >= asset.height;
    const small = await Manipulator.manipulateAsync(
      asset.uri,
      [{ resize: wide ? { width: Math.min(asset.width, 1280) } : { height: Math.min(asset.height, 1280) } }],
      { compress: 0.6, format: Manipulator.SaveFormat.JPEG, base64: true },
    );
    return small.base64 ? { base64: small.base64 } : { problem: "failed" };
  } catch {
    return { problem: "failed" };
  }
}

export const photoProblem: Record<"unavailable" | "denied" | "failed", string> = {
  unavailable: "This needs the newest version of the app. Install Aori again to get it.",
  denied: "Camera access is off. Allow it for Aori in your phone's settings.",
  failed: "That picture could not be used. Try another one.",
};
