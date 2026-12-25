import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import * as Linking from "expo-linking";
import { useFocusEffect, useIsFocused, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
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
import { getCharacter, sendMessage, solveQuestion, speak, type SendMessageOutput } from "@/lib/api.gen";
import { nextHistory, parseHistory, type Turn } from "@/lib/chat-history";
import { NEEDS_NEW_INSTALL } from "@/lib/device";
import { impact, tick } from "@/lib/haptics";
import { tempo, useReduceMotion } from "@/lib/motion";
import { getPhoto, photoProblem } from "@/lib/photo";
import { getPref } from "@/lib/prefs";
import { setSolution } from "@/lib/solution";
import { bestTranscript, Speech, useSpeechRecognitionEvent } from "@/lib/speech";
import { useSession } from "@/lib/supabase-auth";
import { fonts, scene } from "@/lib/theme";
import { playVoice, stopVoice } from "@/lib/voice";
import { whereAmI } from "@/lib/where";

type Beat = { mood: Emotion; line: string };
// What came with her last answer: videos to tap, the article she drew on, the weather she was told, a worked solution.
type Extras = Pick<SendMessageOutput, "youtube" | "source" | "weather"> & { solved?: boolean };
type Her = { name: string; pictures: Record<string, string> };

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
  const [extras, setExtras] = useState<Extras | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [her, setHer] = useState<Her | null>(null);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [picking, setPicking] = useState(false);
  // True while a spoken conversation is running: she listens again after each answer.
  const handsFree = useRef(false);
  const heard = useRef("");
  const sendRef = useRef<(text: string) => void>(() => {});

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
    setExtras(null);
    setHer(null);
    endConversation();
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

  // Her own name and pictures, when the person made her a custom character. Refreshed on every return to this screen.
  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      let current = true;
      getCharacter()
        .then((character) => {
          if (!current) return;
          setHer({
            name: character.name,
            pictures: Object.fromEntries(character.pictures.map((picture) => [picture.emotion, picture.url])),
          });
        })
        .catch(() => {});
      return () => {
        current = false;
        endConversation();
      };
    }, [userId]),
  );

  function endConversation() {
    handsFree.current = false;
    heard.current = "";
    try {
      Speech?.ExpoSpeechRecognitionModule.abort();
    } catch {
      // Nothing was listening.
    }
    stopVoice();
    setListening(false);
    setSpeaking(false);
  }

  async function listen() {
    if (!Speech) {
      handsFree.current = false;
      setNotice(NEEDS_NEW_INSTALL);
      return;
    }
    try {
      const permission = await Speech.ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        handsFree.current = false;
        setNotice("Microphone access is off. Allow it for Aori in your phone's settings.");
        return;
      }
      heard.current = "";
      // en-IN keeps Hindi and Nepali in Roman letters, as on the website.
      Speech.ExpoSpeechRecognitionModule.start({ lang: "en-IN", interimResults: true, maxAlternatives: 3 });
      setListening(true);
    } catch {
      handsFree.current = false;
      setListening(false);
      setNotice("Aori could not start listening. Try again.");
    }
  }

  useSpeechRecognitionEvent("result", (event) => {
    const best = bestTranscript(event.results);
    if (!best) return;
    setSaid(best);
    if (event.isFinal) heard.current = best;
  });
  useSpeechRecognitionEvent("end", () => {
    setListening(false);
    const text = heard.current;
    heard.current = "";
    if (text) sendRef.current(text);
    else handsFree.current = false;
  });
  useSpeechRecognitionEvent("error", (event) => {
    setListening(false);
    handsFree.current = false;
    if (event.error === "not-allowed" || event.error === "service-not-allowed") {
      setNotice("Microphone access is off. Allow it for Aori in your phone's settings.");
    }
  });

  function toggleTalking() {
    setNotice(null);
    if (handsFree.current || listening || speaking) {
      endConversation();
      return;
    }
    handsFree.current = true;
    tick();
    void listen();
  }

  // Says her line out loud when that is switched on, then listens again while a spoken conversation is running.
  async function voice(line: string) {
    const next = () => {
      setSpeaking(false);
      if (handsFree.current) void listen();
    };
    if (!(await getPref("voiceReplies"))) return next();
    try {
      const audio = await speak({ text: line.slice(0, 1200) });
      setSpeaking(true);
      await playVoice(audio.audioBase64, audio.mimeType, next);
    } catch {
      next();
    }
  }

  async function solve(from: "camera" | "library") {
    if (waiting || !userId) return;
    setPicking(false);
    setNotice(null);
    endConversation();
    const photo = await getPhoto(from);
    if ("problem" in photo) {
      if (photo.problem !== "cancelled") setNotice(photoProblem[photo.problem]);
      return;
    }
    setSaid("Sent her a picture");
    setUnsent(null);
    setExtras(null);
    setWaiting(true);
    try {
      const answer = await solveQuestion({ imageBase64: photo.base64, mimeType: "image/jpeg" });
      if (answer.solution) setSolution(answer.solution);
      setExtras(answer.solution ? { solved: true } : null);
      show({ mood: emotionOf(answer.emotion), line: answer.text });
      void voice(answer.text);
    } catch {
      setNotice("Aori could not read that picture. Try again.");
    } finally {
      setWaiting(false);
    }
  }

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
    setNotice(null);
    setPicking(false);
    stopVoice();
    setWaiting(true);
    tick();
    try {
      const place = (await getPref("weather")) ? await whereAmI() : null;
      const reply = await sendMessage({
        message,
        history: history.current,
        localTime: new Date().toString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        ...(place ?? {}),
      });
      history.current = nextHistory(history.current, message, reply.text);
      AsyncStorage.setItem(historyKey(userId), JSON.stringify(history.current)).catch(() => {});
      setExtras({ youtube: reply.youtube ?? null, source: reply.source ?? null, weather: reply.weather ?? null });
      show({ mood: emotionOf(reply.emotion), line: reply.text });
      void voice(reply.text);
    } catch {
      handsFree.current = false;
      setUnsent(message);
    } finally {
      setWaiting(false);
    }
  }

  sendRef.current = (text) => void send(text);

  const mood: Emotion = waiting ? "thinking" : beat.mood;
  const ownPicture = her?.pictures[mood] ?? her?.pictures["smirk"];
  const talking = listening || speaking;
  const open = (url: string) => void Linking.openURL(url).catch(() => setNotice("That link could not be opened."));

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
            source={ownPicture ? { uri: ownPicture } : figures[mood]}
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
            icon="gearshape"
            android="settings"
            label="Settings"
            color={scene.ink}
            className="bg-black/40"
            onPress={() => router.push("/settings")}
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
        <Text style={{ fontFamily: fonts.bold, fontSize: 34, lineHeight: 42, color: scene.accent }}>
          {her?.name || "Aori"}
        </Text>
        {listening && !said ? (
          <Text style={{ fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: scene.quiet }}>
            Listening. Say something.
          </Text>
        ) : null}
        {said ? (
          <Text numberOfLines={1} style={{ fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: scene.quiet }}>
            {listening ? "Listening: " : "You: "}
            {said}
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

        {notice ? (
          <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: scene.ink }}>
            {notice}
          </Text>
        ) : null}

        {!waiting && extras?.weather ? (
          <Text numberOfLines={1} style={{ fontFamily: fonts.medium, fontSize: 14, lineHeight: 18, color: scene.quiet }}>
            {extras.weather}
          </Text>
        ) : null}

        {!waiting && extras?.source ? (
          <Pressable
            accessibilityRole="link"
            onPress={() => open(extras.source?.url ?? "")}
            className="min-h-[44px] justify-center active:opacity-70"
          >
            <Text numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: 15, color: scene.accent }}>
              From Wikipedia: {extras.source.title}
            </Text>
          </Pressable>
        ) : null}

        {!waiting && extras?.solved ? (
          <GlassButton label="See the full solution" onPress={() => router.push("/solution")} prominent />
        ) : null}

        {!waiting && extras?.youtube ? (
          <View className="gap-stack">
            {extras.youtube.videos.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <View className="flex-row gap-item">
                  {extras.youtube.videos.map((video) => (
                    <Pressable
                      key={video.videoId}
                      accessibilityRole="link"
                      accessibilityLabel={`Play ${video.title} on YouTube`}
                      onPress={() => open(`https://www.youtube.com/watch?v=${video.videoId}`)}
                      className="w-[168px] gap-inline active:opacity-70"
                    >
                      <Image
                        source={{ uri: video.thumbnail }}
                        style={{ width: 168, height: 94, borderRadius: 12 }}
                        contentFit="cover"
                        accessible={false}
                      />
                      <Text numberOfLines={2} style={{ fontFamily: fonts.medium, fontSize: 13, lineHeight: 17, color: scene.ink }}>
                        {video.title}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            ) : null}
            <Pressable
              accessibilityRole="link"
              onPress={() => open(extras.youtube?.searchUrl ?? "")}
              className="min-h-[44px] justify-center active:opacity-70"
            >
              <Text numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: 15, color: scene.accent }}>
                Open "{extras.youtube.query}" on YouTube
              </Text>
            </Pressable>
          </View>
        ) : null}

        {picking ? (
          <View className="flex-row gap-stack">
            <GlassButton label="Take a photo" onPress={() => void solve("camera")} />
            <GlassButton label="Choose a picture" onPress={() => void solve("library")} />
          </View>
        ) : null}

        {unsent ? <GlassButton label="Try again" onPress={() => void send(unsent)} prominent /> : null}

        {loading ? (
          <View style={{ minHeight: 50 }} />
        ) : userId ? (
          <View className="flex-row items-end gap-stack">
            <IconButton
              icon="camera"
              android="photo_camera"
              label="Show her a question or picture"
              color={scene.ink}
              disabled={waiting}
              className={picking ? "bg-primary" : "bg-white/15"}
              onPress={() => setPicking((now) => !now)}
            />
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
            {draft.trim().length > 0 ? (
              <IconButton
                icon="arrow.up"
                label="Send"
                color={scene.ink}
                disabled={waiting}
                className={waiting ? "bg-white/15" : "bg-primary"}
                onPress={() => void send()}
              />
            ) : talking ? (
              <IconButton
                icon="stop.fill"
                android="stop"
                label="Stop talking"
                color={scene.ink}
                className="bg-destructive"
                onPress={toggleTalking}
              />
            ) : (
              <IconButton
                icon="mic.fill"
                label="Talk to Aori"
                color={scene.ink}
                disabled={waiting}
                className={waiting ? "bg-white/15" : "bg-primary"}
                onPress={toggleTalking}
              />
            )}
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
