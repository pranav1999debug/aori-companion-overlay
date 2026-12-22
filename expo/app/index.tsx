import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useIsFocused, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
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

import { IconButton } from "@/components/IconButton";
import { GlassButton } from "@/components/ui/GlassButton";
import { emotionOf, figures, scenes, type Emotion } from "@/lib/aori-art";
import { greetingFor, pokeReaction } from "@/lib/aori-lines";
import { sendMessage } from "@/lib/api.gen";
import { nextHistory, parseHistory, type Turn } from "@/lib/chat-history";
import { impact, tick } from "@/lib/haptics";
import { tempo, useReduceMotion } from "@/lib/motion";
import { useSession } from "@/lib/supabase-auth";
import { fonts, scene } from "@/lib/theme";

type Beat = { mood: Emotion; line: string };

const historyKey = (userId: string) => `aori-history-${userId}`;

export default function AoriScreen() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const router = useRouter();
  const reduceMotion = useReduceMotion();
  const { session, loading } = useSession();
  const userId = session?.user.id;

  const [beat, setBeat] = useState<Beat>(() => greetingFor(new Date().getHours()));
  const [beatKey, setBeatKey] = useState(0);
  const [pokes, setPokes] = useState(0);
  const [draft, setDraft] = useState("");
  const [said, setSaid] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [unsent, setUnsent] = useState<string | null>(null);
  const history = useRef<Turn[]>([]);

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

  // Each account keeps its own conversation on this phone.
  useEffect(() => {
    history.current = [];
    setSaid(null);
    setUnsent(null);
    if (!userId) return;
    let current = true;
    AsyncStorage.getItem(historyKey(userId))
      .then((stored) => {
        if (current) history.current = parseHistory(stored);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [userId]);

  const figureStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: press.value }, { scaleY: press.value * (1 + breath.value * 0.01) }],
  }));

  function show(next: Beat) {
    setBeat(next);
    setBeatKey((key) => key + 1);
  }

  function poke() {
    if (waiting) return;
    const next = pokes + 1;
    setPokes(next);
    setUnsent(null);
    show(pokeReaction(next));
    impact();
  }

  async function send(retry?: string) {
    const message = (retry ?? draft).trim();
    if (!message || waiting || !userId) return;
    if (!retry) setDraft("");
    setSaid(message);
    setUnsent(null);
    setWaiting(true);
    tick();
    try {
      const reply = await sendMessage({
        message,
        history: history.current,
        localTime: new Date().toString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      history.current = nextHistory(history.current, message, reply.text);
      AsyncStorage.setItem(historyKey(userId), JSON.stringify(history.current)).catch(() => {});
      show({ mood: emotionOf(reply.emotion), line: reply.text });
    } catch {
      setUnsent(message);
    } finally {
      setWaiting(false);
    }
  }

  const mood: Emotion = waiting ? "thinking" : beat.mood;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="bg-background"
    >
      {focused ? <StatusBar style="light" /> : null}
      <Image source={scenes[mood]} style={StyleSheet.absoluteFill} contentFit="cover" transition={300} />
      <LinearGradient
        pointerEvents="none"
        colors={scene.scrim}
        locations={[0, 0.5, 1]}
        style={[StyleSheet.absoluteFill, { top: "38%" }]}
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
            source={figures[mood]}
            style={{ flex: 1 }}
            contentFit="contain"
            contentPosition="bottom"
            accessible={false}
          />
        </Animated.View>
      </Pressable>

      {userId ? (
        <View className="absolute right-inset flex-row gap-stack" style={{ top: insets.top + 8 }}>
          <IconButton
            icon="photo.on.rectangle"
            label="Memories"
            color={scene.ink}
            className="bg-black/40"
            onPress={() => router.push("/memories")}
          />
          <IconButton
            icon="person.circle"
            label="Account"
            color={scene.ink}
            className="bg-black/40"
            onPress={() => router.push("/account")}
          />
        </View>
      ) : null}

      <View className="gap-stack px-margin pt-item" style={{ paddingBottom: insets.bottom + 16 }}>
        <Text style={{ fontFamily: fonts.bold, fontSize: 34, lineHeight: 42, color: scene.accent }}>Aori</Text>
        {said ? (
          <Text numberOfLines={1} style={{ fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: scene.quiet }}>
            You: {said}
          </Text>
        ) : null}
        <ScrollView
          style={{ maxHeight: 148, minHeight: 56, flexGrow: 0, flexShrink: 0, flexBasis: "auto" }}
          keyboardShouldPersistTaps="handled"
        >
          {waiting ? (
            <View accessibilityLabel="Aori is thinking" className="gap-stack pt-inline">
              <View className="h-[14px] w-4/5 rounded-full bg-white/20" />
              <View className="h-[14px] w-1/2 rounded-full bg-white/20" />
            </View>
          ) : unsent ? (
            <Text style={{ fontFamily: fonts.medium, fontSize: 17, lineHeight: 24, color: scene.ink }}>
              Aori could not be reached. Your message was not sent.
            </Text>
          ) : (
            <Animated.View
              key={beatKey}
              entering={reduceMotion ? undefined : FadeInDown.springify().dampingRatio(1).duration(240)}
            >
              <Text
                accessibilityLiveRegion="polite"
                style={{ fontFamily: fonts.medium, fontSize: 22, lineHeight: 28, color: scene.ink }}
              >
                {beat.line}
              </Text>
            </Animated.View>
          )}
        </ScrollView>

        {unsent ? <GlassButton label="Try again" onPress={() => void send(unsent)} prominent /> : null}

        {loading ? (
          <View style={{ minHeight: 50 }} />
        ) : userId ? (
          <View className="flex-row items-end gap-stack">
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Say something to Aori"
              placeholderTextColor={scene.quiet}
              accessibilityLabel="Message to Aori"
              multiline
              maxLength={2000}
              returnKeyType="send"
              submitBehavior="submit"
              onSubmitEditing={() => void send()}
              className="min-h-[48px] flex-1 rounded-hero bg-white/15 px-4 py-3"
              style={{ fontFamily: fonts.medium, fontSize: 17, color: scene.ink, maxHeight: 120 }}
            />
            <IconButton
              icon="arrow.up"
              label="Send"
              color={scene.ink}
              disabled={waiting || draft.trim().length === 0}
              className={waiting || draft.trim().length === 0 ? "bg-white/15" : "bg-primary"}
              onPress={() => void send()}
            />
          </View>
        ) : (
          <View className="flex-row items-center gap-item">
            <GlassButton label="Sign in to talk" onPress={() => router.push("/sign-in")} prominent />
            <Pressable
              accessibilityRole="button"
              onPress={poke}
              className="min-h-[48px] justify-center px-4 active:opacity-70"
            >
              <Text style={{ fontFamily: fonts.bold, fontSize: 17, color: scene.ink }}>Poke her</Text>
            </Pressable>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
