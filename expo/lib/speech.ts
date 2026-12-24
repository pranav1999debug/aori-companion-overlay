import { requireOptionalNativeModule } from "expo";
import type * as SpeechModule from "expo-speech-recognition";
import { Platform } from "react-native";

export const Speech: typeof SpeechModule | null = Platform.OS === "web" || requireOptionalNativeModule("ExpoSpeechRecognition") ? require("expo-speech-recognition") : null;

export const useSpeechRecognitionEvent: typeof SpeechModule.useSpeechRecognitionEvent = Speech?.useSpeechRecognitionEvent ?? (() => {});

/** Of the things the phone thinks it heard, the one written most in Latin letters, so Hinglish stays Romanized. */
export function bestTranscript(results: readonly { transcript: string }[]): string {
  let best = "";
  let bestScore = -1;
  for (const { transcript } of results) {
    const score = (transcript.match(/[A-Za-z]/g) ?? []).length;
    if (score > bestScore) {
      best = transcript;
      bestScore = score;
    }
  }
  return best.trim();
}
