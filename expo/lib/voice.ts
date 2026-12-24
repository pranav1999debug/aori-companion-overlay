import type { AudioPlayer } from "expo-audio";
import { File, Paths } from "expo-file-system";
import { Platform } from "react-native";

import { AudioKit } from "./device";

let player: AudioPlayer | null = null;
let finish: (() => void) | null = null;

/** Stops whatever Aori is saying. The interrupted line's `onDone` still runs once. */
export function stopVoice(): void {
  const done = finish;
  finish = null;
  try {
    player?.remove();
  } catch {
    // Already released.
  }
  player = null;
  done?.();
}

/** Plays one spoken line; `onDone` runs when it ends, is stopped or cannot play. */
export async function playVoice(audioBase64: string, mimeType: string, onDone: () => void): Promise<void> {
  stopVoice();
  if (!AudioKit) {
    onDone();
    return;
  }
  try {
    let source = `data:${mimeType};base64,${audioBase64}`;
    if (Platform.OS !== "web") {
      const file = new File(Paths.cache, "aori-voice.wav");
      if (file.exists) file.delete();
      file.create();
      file.write(audioBase64, { encoding: "base64" });
      source = file.uri;
    }
    await AudioKit.setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    const next = AudioKit.createAudioPlayer(source);
    player = next;
    finish = onDone;
    next.addListener("playbackStatusUpdate", (status) => {
      if (status.didJustFinish && player === next) stopVoice();
    });
    next.play();
  } catch {
    stopVoice();
    onDone();
  }
}
