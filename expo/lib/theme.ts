import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#f6f7f9",
    foreground: "#1b2232",
    card: "#ffffff",
    cardForeground: "#1b2232",
    primary: "#1866dc",
    primaryForeground: "#ffffff",
    secondary: "#e4e7ec",
    secondaryForeground: "#1b2232",
    muted: "#e4e7ec",
    mutedForeground: "#555c6c",
    destructive: "#d70015",
    destructiveForeground: "#ffffff",
    border: "#dce0e5",
    input: "#e4e7ec",
  },
  dark: {
    background: "#0e121b",
    foreground: "#e9eaed",
    card: "#171c26",
    cardForeground: "#e9eaed",
    primary: "#2a6fe0",
    primaryForeground: "#ffffff",
    secondary: "#222835",
    secondaryForeground: "#e9eaed",
    muted: "#222835",
    mutedForeground: "#9ca1af",
    destructive: "#ff453a",
    destructiveForeground: "#000000",
    border: "#29303d",
    input: "#222835",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};

// Aori's idea: a visual-novel dialogue screen. Her sprite stands in her scene and her line sits on the navy of her blazer.
// Text and scrim over her scenes, which are dark in both appearances.
export const scene = {
  scrim: ["rgba(10,16,32,0)", "rgba(10,16,32,0.82)", "rgba(10,16,32,0.96)"],
  ink: "#f4f6fb",
  accent: "#7fb2ff",
  quiet: "#b4bdd0",
} as const;

// M PLUS Rounded 1c, the face of Aori's website, loaded in app/_layout.tsx.
export const fonts = { medium: "MPLUSRounded1c_500Medium", bold: "MPLUSRounded1c_700Bold" } as const;
