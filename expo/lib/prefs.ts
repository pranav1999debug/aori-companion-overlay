import AsyncStorage from "@react-native-async-storage/async-storage";

// Choices kept on this phone only.
const defaults = { voiceReplies: true, weather: false } as const;
export type Pref = keyof typeof defaults;

export async function getPref(name: Pref): Promise<boolean> {
  try {
    const stored = await AsyncStorage.getItem(`aori-pref-${name}`);
    return stored === null ? defaults[name] : stored === "1";
  } catch {
    return defaults[name];
  }
}

export function setPref(name: Pref, value: boolean): void {
  AsyncStorage.setItem(`aori-pref-${name}`, value ? "1" : "0").catch(() => {});
}
