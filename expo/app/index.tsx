import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GlassButton } from "@/components/ui/GlassButton";
import { greetingFor, pokeReaction, type Beat, type Mood } from "@/lib/aori-lines";
import { impact } from "@/lib/haptics";
import { tempo, useReduceMotion } from "@/lib/motion";
import { fonts, scene } from "@/lib/theme";

const figures: Record<Mood, number> = {
  smirk: require("../assets/aori/smirk.png"),
  happy: require("../assets/aori/happy.png"),
  sleepy: require("../assets/aori/sleepy.png"),
  angry: require("../assets/aori/angry.png"),
  shy: require("../assets/aori/shy.png"),
};

const scenes: Record<Mood, number> = {
  smirk: require("../assets/aori/scene-smirk.jpg"),
  happy: require("../assets/aori/scene-happy.jpg"),
  sleepy: require("../assets/aori/scene-sleepy.jpg"),
  angry: require("../assets/aori/scene-angry.jpg"),
  shy: require("../assets/aori/scene-shy.jpg"),
};

export default function AoriScreen() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const reduceMotion = useReduceMotion();
  const [beat, setBeat] = useState<Beat>(() => greetingFor(new Date().getHours()));
  const [pokes, setPokes] = useState(0);

  const breath = useSharedValue(0);
  const press = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      cancelAnimation(breath);
      breath.value = 0;
      return;
    }
    breath.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(breath);
  }, [breath, reduceMotion]);

  const figureStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: press.value }, { scaleY: press.value * (1 + breath.value * 0.01) }],
  }));

  function poke() {
    const next = pokes + 1;
    setPokes(next);
    setBeat(pokeReaction(next));
    impact();
  }

  return (
    <View className="flex-1 bg-background">
      {focused ? <StatusBar style="light" /> : null}
      <Image source={scenes[beat.mood]} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
      <LinearGradient
        pointerEvents="none"
        colors={scene.scrim}
        locations={[0, 0.5, 1]}
        style={[StyleSheet.absoluteFill, { top: "42%" }]}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Aori. Poke her"
        onPress={poke}
        onPressIn={() => {
          press.value = withSpring(0.97, { dampingRatio: 1, duration: tempo.press });
        }}
        onPressOut={() => {
          press.value = withSpring(1, { dampingRatio: 1, duration: tempo.press });
        }}
        className="flex-1"
        style={{ paddingTop: insets.top + 12 }}
      >
        <Animated.View style={[{ flex: 1, transformOrigin: "bottom" }, figureStyle]}>
          <Image
            source={figures[beat.mood]}
            style={{ flex: 1 }}
            contentFit="contain"
            contentPosition="bottom"
            accessible={false}
          />
        </Animated.View>
      </Pressable>

      <View className="gap-stack px-margin pt-item" style={{ paddingBottom: insets.bottom + 20 }}>
        <Text style={{ fontFamily: fonts.bold, fontSize: 34, lineHeight: 42, color: scene.accent }}>Aori</Text>
        <View style={{ minHeight: 56 }}>
          <Animated.View
            key={`${pokes}-${beat.line}`}
            entering={reduceMotion ? undefined : FadeInDown.springify().dampingRatio(1).duration(240)}
          >
            <Text
              accessibilityLiveRegion="polite"
              style={{ fontFamily: fonts.medium, fontSize: 22, lineHeight: 28, color: scene.ink }}
            >
              {beat.line}
            </Text>
          </Animated.View>
        </View>
        <GlassButton label="Poke her" onPress={poke} prominent />
      </View>
    </View>
  );
}
