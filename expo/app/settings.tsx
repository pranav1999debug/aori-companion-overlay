import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Choice } from "@/components/Choice";
import { Toggle } from "@/components/native/Toggle";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { getSettings, updateSettings, type GetSettingsOutput } from "@/lib/api.gen";
import { Location, NEEDS_NEW_INSTALL } from "@/lib/device";
import { getPref, setPref } from "@/lib/prefs";
import { useSession } from "@/lib/supabase-auth";
import { allowLocation } from "@/lib/where";

const personalities = [
  { value: "tsundere", label: "Tsundere", detail: "Acts annoyed, secretly cares" },
  { value: "deredere", label: "Sweet and loving", detail: "Warm and openly affectionate" },
  { value: "kuudere", label: "Cool and calm", detail: "Few words, dry humour" },
  { value: "yandere", label: "Yandere", detail: "Devoted and possessive" },
  { value: "sadodere", label: "Teasing", detail: "Loves to fluster you" },
  { value: "flirty", label: "Flirty and bold", detail: "Confident, no filter" },
] as const;

const boldness = [
  { value: "mild", label: "Mild", detail: "Playful and safe" },
  { value: "spicy", label: "Spicy", detail: "More teasing and flirting" },
  { value: "hot", label: "Hot", detail: "Bold and suggestive" },
  { value: "unhinged", label: "Unhinged", detail: "No holding back" },
] as const;

const languages = [
  { value: "english", label: "English" },
  { value: "multilingual", label: "Multilingual", detail: "English with Hindi, Nepali and Japanese" },
  { value: "hindi", label: "Hinglish" },
  { value: "nepali", label: "Nepali mix" },
  { value: "japanese", label: "Japanese mix" },
] as const;

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const { session, loading } = useSession();
  const [settings, setSettings] = useState<GetSettingsOutput | null>(null);
  const [name, setName] = useState("");
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [voiceReplies, setVoiceReplies] = useState(true);
  const [weather, setWeather] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const loaded = await getSettings();
      setSettings(loaded);
      setName(loaded.name);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (session) void load();
    void getPref("voiceReplies").then(setVoiceReplies);
    void getPref("weather").then(setWeather);
  }, [session, load]);

  useEffect(() => {
    if (!loading && !session) router.replace("/");
  }, [loading, session, router]);

  // The choice shows at once; a save that fails puts the old one back.
  async function change(changes: Parameters<typeof updateSettings>[0]) {
    if (!settings) return;
    const before = settings;
    setNotice(null);
    setSettings({ ...settings, ...changes });
    try {
      setSettings(await updateSettings(changes));
    } catch {
      setSettings(before);
      setNotice(before.name ? "That change was not saved. Try again." : "Save your name first, then choose.");
    }
  }

  async function saveName() {
    const next = name.trim();
    if (!next || !settings) return;
    await change({ name: next });
    toast.show({ message: "Name saved" });
  }

  async function toggleWeather(on: boolean) {
    setNotice(null);
    if (on && !Location) {
      setNotice(NEEDS_NEW_INSTALL);
      return;
    }
    if (on && !(await allowLocation())) {
      setNotice("Location access is off. Allow it for Aori in your phone's settings.");
      return;
    }
    setWeather(on);
    setPref("weather", on);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 32, gap: 32 }}
      >
        {failed ? (
          <View className="gap-item">
            <Text>Your settings could not be loaded.</Text>
            <Button onPress={() => void load()}>Try again</Button>
          </View>
        ) : settings ? (
          <>
            {notice ? <Text className="text-destructive">{notice}</Text> : null}
            <View className="gap-stack">
              <Text variant="subtitle">What she calls you</Text>
              <View className="flex-row items-center gap-stack">
                <Input
                  value={name}
                  onChangeText={setName}
                  placeholder="Your name"
                  accessibilityLabel="Your name"
                  maxLength={60}
                  returnKeyType="done"
                  onSubmitEditing={() => void saveName()}
                  className="flex-1"
                />
                <Button disabled={!name.trim() || name.trim() === settings.name} onPress={() => void saveName()}>
                  Save
                </Button>
              </View>
            </View>

            <Choice
              label="Boldness"
              options={boldness}
              value={settings.boldness}
              onChange={(value) => void change({ boldness: value })}
            />
            <Choice
              label="Language"
              options={languages}
              value={settings.language}
              onChange={(value) => void change({ language: value })}
            />
            <Choice
              label="Personality"
              options={personalities}
              value={settings.personality}
              onChange={(value) => void change({ personality: value })}
            />

            <View className="gap-item">
              <Text variant="subtitle">On this phone</Text>
              <Toggle
                label="Speak her replies"
                detail="Aori says her answers out loud"
                value={voiceReplies}
                onChange={(on) => {
                  setVoiceReplies(on);
                  setPref("voiceReplies", on);
                }}
              />
              <Toggle
                label="Weather outside"
                detail="Uses your location so she knows the weather"
                value={weather}
                onChange={(on) => void toggleWeather(on)}
              />
            </View>

            <Button variant="tinted" onPress={() => router.push("/character")}>
              Change her character
            </Button>
          </>
        ) : (
          <View accessibilityLabel="Loading settings" className="gap-inset">
            {[0, 1, 2, 3, 4].map((row) => (
              <View key={row} className="h-[52px] rounded-control bg-muted" />
            ))}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
