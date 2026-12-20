import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GoogleButton } from "@/components/GoogleButton";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { lovable, NativeSignInError } from "@/integrations/lovable";
import { signIn, useSession } from "@/lib/supabase-auth";

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { session } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // Signed in, by either way: back to Aori.
  useEffect(() => {
    if (!session) return;
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }, [session, router]);

  async function withPassword() {
    if (busy) return;
    if (!email.trim() || !password) {
      setProblem("Enter your email and password.");
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await signIn(email.trim(), password);
    } catch {
      setProblem("That email and password did not match an Aori account.");
    } finally {
      setBusy(false);
    }
  }

  async function withGoogle() {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    const result = await lovable.auth.signInWithOAuth("google");
    setBusy(false);
    if (!result.error) return;
    if (result.error instanceof NativeSignInError && result.error.code === "cancelled") return;
    setProblem("Google sign-in did not finish. Try again.");
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="bg-background"
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32, gap: 12 }}
      >
        <Text className="mb-item text-muted-foreground">
          Use the same account as on the Aori website. Your profile and memories come with you.
        </Text>
        <GoogleButton onPress={() => void withGoogle()} disabled={busy} />
        <Text variant="caption" className="my-stack text-center">
          or with your email
        </Text>
        <Input
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          accessibilityLabel="Email"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
        />
        <Input
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          accessibilityLabel="Password"
          secureTextEntry
          textContentType="password"
          autoComplete="current-password"
          onSubmitEditing={() => void withPassword()}
        />
        {problem ? (
          <Text accessibilityLiveRegion="polite" className="text-destructive">
            {problem}
          </Text>
        ) : null}
        <View className="mt-stack">
          <Button onPress={() => void withPassword()} disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
