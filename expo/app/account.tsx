import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { deleteAccount, getMe, type GetMeOutput } from "@/lib/api.gen";
import { signOut, useSession } from "@/lib/supabase-auth";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-h-[52px] flex-row items-center justify-between gap-item border-b-hairline border-border">
      <Text className="text-muted-foreground">{label}</Text>
      <Text className="flex-1 text-right" numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { session, loading } = useSession();
  const [me, setMe] = useState<GetMeOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setMe(await getMe());
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (session) void load();
  }, [session, load]);

  // Signed out, here or by deleting the account: back to Aori.
  useEffect(() => {
    if (loading || session) return;
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }, [loading, session, router]);

  async function remove() {
    if (deleting) return;
    setDeleting(true);
    setDeleteFailed(false);
    try {
      await deleteAccount();
      await signOut();
    } catch {
      setDeleteFailed(true);
      setDeleting(false);
    }
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 32 }}
    >
      {failed ? (
        <View className="gap-item py-inset">
          <Text>Your account details could not be loaded.</Text>
          <Button onPress={() => void load()}>Try again</Button>
        </View>
      ) : me ? (
        <View>
          <Fact label="Name" value={me.name || "Not set yet"} />
          <Fact label="Email" value={me.email} />
          <Fact label="Companion" value={me.characterName} />
          <Fact label="Affection" value={`${me.affectionLevel} of 100`} />
        </View>
      ) : (
        <View accessibilityLabel="Loading account" className="gap-inset py-inset">
          {[0, 1, 2, 3].map((row) => (
            <View key={row} className="h-[20px] rounded-full bg-muted" />
          ))}
        </View>
      )}

      <View className="mt-group gap-item">
        <Button variant="tinted" onPress={() => router.push("/privacy")}>
          Privacy
        </Button>
        <Button variant="tinted" onPress={() => void signOut()}>
          Sign out
        </Button>
      </View>

      <View className="mt-pause gap-item">
        {confirming ? (
          <>
            <Text>
              This deletes your Aori account, profile and saved memories on the website and the phone. It cannot be
              undone.
            </Text>
            {deleteFailed ? <Text className="text-destructive">Your account was not deleted. Try again.</Text> : null}
            <Pressable
              accessibilityRole="button"
              disabled={deleting}
              onPress={() => void remove()}
              className="min-h-[48px] items-center justify-center rounded-control bg-destructive px-4 active:opacity-80"
            >
              <Text className="font-semibold text-destructive-foreground">
                {deleting ? "Deleting…" : "Delete my account forever"}
              </Text>
            </Pressable>
            <Button variant="ghost" disabled={deleting} onPress={() => setConfirming(false)}>
              Keep my account
            </Button>
          </>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => setConfirming(true)}
            className="min-h-[48px] items-center justify-center px-4 active:opacity-70"
          >
            <Text className="text-destructive">Delete account</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}
