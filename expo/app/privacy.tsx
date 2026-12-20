import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";

const sections = [
  {
    title: "What Aori keeps",
    body: "Your email address for signing in, the profile you set up (your name, interests and how Aori should behave), and the photos and descriptions you ask her to remember.",
  },
  {
    title: "Your messages",
    body: "What you write is sent to an AI service to produce Aori's reply. The recent conversation is kept on this phone so she can stay on topic; it is not saved to your account.",
  },
  {
    title: "Your choices",
    body: "You can sign out at any time. Deleting your account from the Account screen removes your profile, memories and sign-in for good.",
  },
];

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 32, gap: 8 }}
    >
      {sections.map((section) => (
        <Text key={section.title} className="mb-item">
          <Text variant="subtitle">{section.title}</Text>
          {"\n"}
          <Text className="text-muted-foreground">{section.body}</Text>
        </Text>
      ))}
    </ScrollView>
  );
}
