import { Location } from "./device";

/** Asks once for the phone's location; true when Aori may use it. */
export async function allowLocation(): Promise<boolean> {
  if (!Location) return false;
  try {
    return (await Location.requestForegroundPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Where the phone is, or null when that is not allowed or not known. Never prompts. */
export async function whereAmI(): Promise<{ latitude: number; longitude: number } | null> {
  if (!Location) return null;
  try {
    if (!(await Location.getForegroundPermissionsAsync()).granted) return null;
    const position =
      (await Location.getLastKnownPositionAsync({ maxAge: 30 * 60 * 1000 })) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
    return { latitude: position.coords.latitude, longitude: position.coords.longitude };
  } catch {
    return null;
  }
}
