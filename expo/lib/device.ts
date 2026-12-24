// Phone capabilities that an older installed copy of the app may not have yet. Each is null there, and screens say so.
import { requireOptionalNativeModule } from "expo";
import type * as AudioModule from "expo-audio";
import type * as ManipulatorModule from "expo-image-manipulator";
import type * as PickerModule from "expo-image-picker";
import type * as LocationModule from "expo-location";
import { Platform } from "react-native";

export const AudioKit: typeof AudioModule | null = Platform.OS === "web" || requireOptionalNativeModule("ExpoAudio") ? require("expo-audio") : null;
export const Picker: typeof PickerModule | null = Platform.OS === "web" || requireOptionalNativeModule("ExponentImagePicker") ? require("expo-image-picker") : null;
export const Manipulator: typeof ManipulatorModule | null = Platform.OS === "web" || requireOptionalNativeModule("ExpoImageManipulator") ? require("expo-image-manipulator") : null;
export const Location: typeof LocationModule | null = Platform.OS === "web" || requireOptionalNativeModule("ExpoLocation") ? require("expo-location") : null;

export const NEEDS_NEW_INSTALL = "This needs the newest version of the app. Install Aori again to get it.";
