import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Choice } from "@/components/Choice";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { figures } from "@/lib/aori-art";
import {
  ApiError,
  getCharacter,
  lookupCharacter,
  resetCharacter,
  saveCharacter,
  setCharacterPicture,
  type GetCharacterOutput,
} from "@/lib/api.gen";
import { getPhoto, photoProblem } from "@/lib/photo";
import { useSession } from "@/lib/supabase-auth";

const genders = [
  { value: "female", label: "Female voice" },
  { value: "male", label: "Male voice" },
] as const;

type Draft = Pick<GetCharacterOutput, "name" | "personality" | "speakingStyle" | "appearance" | "gender">;
type Busy = "lookup" | "save" | "picture" | "reset" | null;

export default function CharacterScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const { session, loading } = useSession();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [picture, setPicture] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<Busy>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const fill = useCallback((character: GetCharacterOutput) => {
    setDraft({
      name: character.name,
      personality: character.personality,
      speakingStyle: character.speakingStyle,
      appearance: character.appearance,
      gender: character.gender,
    });
    setPicture(character.pictures.find((item) => item.emotion === "smirk")?.url ?? character.pictures[0]?.url ?? null);
  }, []);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      fill(await getCharacter());
    } catch {
      setFailed(true);
    }
  }, [fill]);

  useEffect(() => {
    if (session) void load();
  }, [session, load]);

  useEffect(() => {
    if (!loading && !session) router.replace("/");
  }, [loading, session, router]);

  async function lookup() {
    const wanted = query.trim();
    if (wanted.length < 2 || busy || !draft) return;
    setBusy("lookup");
    setNotice(null);
    try {
      const found = await lookupCharacter({ query: wanted });
      setDraft({
        name: found.name,
        personality: found.personality,
        speakingStyle: found.speakingStyle,
        appearance: found.appearance,
        gender: found.gender,
      });
      setNotice(`Filled in ${found.name}${found.series ? ` from ${found.series}` : ""}. Check it over, then save.`);
    } catch (error) {
      setNotice(
        error instanceof ApiError && error.status === 404
          ? "No character found by that name. Try adding the series."
          : "The character could not be looked up. Try again.",
      );
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    if (!draft || busy) return;
    setBusy("save");
    setNotice(null);
    try {
      fill(
        await saveCharacter({
          name: draft.name,
          personality: draft.personality,
          speakingStyle: draft.speakingStyle,
          appearance: draft.appearance,
          gender: draft.gender === "male" ? "male" : "female",
        }),
      );
      toast.show({ message: "Character saved" });
    } catch (error) {
      setNotice(
        error instanceof ApiError && error.status === 409
          ? "Set your name in Settings first."
          : "The character was not saved. Try again.",
      );
    } finally {
      setBusy(null);
    }
  }

  async function choosePicture(from: "camera" | "library") {
    if (busy) return;
    setNotice(null);
    const photo = await getPhoto(from);
    if ("problem" in photo) {
      if (photo.problem !== "cancelled") setNotice(photoProblem[photo.problem]);
      return;
    }
    setBusy("picture");
    try {
      const { pictures } = await setCharacterPicture({ imageBase64: photo.base64 });
      setPicture(pictures.find((item) => item.emotion === "smirk")?.url ?? null);
      toast.show({ message: "Picture updated" });
    } catch {
      setNotice("The picture was not uploaded. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function reset() {
    if (busy) return;
    setBusy("reset");
    setNotice(null);
    try {
      fill(await resetCharacter());
      setConfirmingReset(false);
      toast.show({ message: "Back to Aori" });
    } catch {
      setNotice("She was not reset. Try again.");
    } finally {
      setBusy(null);
    }
  }

  const edit = (field: keyof Draft) => (value: string) => setDraft((now) => (now ? { ...now, [field]: value } : now));

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 32, gap: 24 }}
      >
        {failed ? (
          <View className="gap-item">
            <Text>Her character could not be loaded.</Text>
            <Button onPress={() => void load()}>Try again</Button>
          </View>
        ) : draft ? (
          <>
            <View className="flex-row items-center gap-inset">
              <Image
                source={picture ? { uri: picture } : figures.smirk}
                style={{ width: 96, height: 128, borderRadius: 16 }}
                contentFit="cover"
                contentPosition="top"
                accessibilityLabel="Her picture"
              />
              <View className="flex-1 gap-stack">
                <Button variant="tinted" disabled={busy !== null} onPress={() => void choosePicture("library")}>
                  {busy === "picture" ? "Uploading…" : "Choose a picture"}
                </Button>
                <Button variant="ghost" disabled={busy !== null} onPress={() => void choosePicture("camera")}>
                  Take a photo
                </Button>
              </View>
            </View>

            <View className="gap-stack">
              <Text variant="subtitle">Become a known character</Text>
              <Text className="text-muted-foreground">Type a name and Aori fills in the rest.</Text>
              <View className="flex-row items-center gap-stack">
                <Input
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Rem from Re:Zero"
                  accessibilityLabel="Character to look up"
                  maxLength={120}
                  returnKeyType="search"
                  onSubmitEditing={() => void lookup()}
                  className="flex-1"
                />
                <Button disabled={busy !== null || query.trim().length < 2} onPress={() => void lookup()}>
                  {busy === "lookup" ? "Looking…" : "Look up"}
                </Button>
              </View>
            </View>

            {notice ? <Text accessibilityLiveRegion="polite">{notice}</Text> : null}

            <View className="gap-stack">
              <Text variant="subtitle">Name</Text>
              <Input value={draft.name} onChangeText={edit("name")} placeholder="Aori" accessibilityLabel="Name" maxLength={80} />
            </View>
            <View className="gap-stack">
              <Text variant="subtitle">Personality</Text>
              <Input
                value={draft.personality}
                onChangeText={edit("personality")}
                placeholder="How she behaves and treats you"
                accessibilityLabel="Personality"
                multiline
                maxLength={3000}
                className="min-h-[96px]"
                style={{ textAlignVertical: "top" }}
              />
            </View>
            <View className="gap-stack">
              <Text variant="subtitle">How she talks</Text>
              <Input
                value={draft.speakingStyle}
                onChangeText={edit("speakingStyle")}
                placeholder="Catchphrases and speech habits"
                accessibilityLabel="How she talks"
                multiline
                maxLength={3000}
                className="min-h-[96px]"
                style={{ textAlignVertical: "top" }}
              />
            </View>
            <View className="gap-stack">
              <Text variant="subtitle">Looks</Text>
              <Input
                value={draft.appearance}
                onChangeText={edit("appearance")}
                placeholder="Hair, eyes, outfit"
                accessibilityLabel="Looks"
                multiline
                maxLength={2000}
                className="min-h-[72px]"
                style={{ textAlignVertical: "top" }}
              />
            </View>
            <Choice label="Voice" options={genders} value={draft.gender} onChange={edit("gender")} />

            <Button disabled={busy !== null} onPress={() => void save()}>
              {busy === "save" ? "Saving…" : "Save character"}
            </Button>

            {confirmingReset ? (
              <View className="gap-item">
                <Text>This removes the custom name, personality and every picture you uploaded, here and on the website.</Text>
                <Pressable
                  accessibilityRole="button"
                  disabled={busy !== null}
                  onPress={() => void reset()}
                  className="min-h-[48px] items-center justify-center rounded-control bg-destructive px-4 active:opacity-80"
                >
                  <Text className="font-semibold text-destructive-foreground">
                    {busy === "reset" ? "Resetting…" : "Reset to Aori"}
                  </Text>
                </Pressable>
                <Button variant="ghost" disabled={busy !== null} onPress={() => setConfirmingReset(false)}>
                  Keep this character
                </Button>
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmingReset(true)}
                className="min-h-[48px] items-center justify-center px-4 active:opacity-70"
              >
                <Text className="text-destructive">Reset to the original Aori</Text>
              </Pressable>
            )}
          </>
        ) : (
          <View accessibilityLabel="Loading character" className="gap-inset">
            {[0, 1, 2, 3].map((row) => (
              <View key={row} className="h-[72px] rounded-control bg-muted" />
            ))}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
