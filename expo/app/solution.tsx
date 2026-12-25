import { useRouter } from "expo-router";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { getSolution, readableSolution } from "@/lib/solution";

export default function SolutionScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const solution = readableSolution(getSolution());

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 32 }}
    >
      {solution ? (
        <Text selectable className="leading-7">
          {solution}
        </Text>
      ) : (
        <View className="gap-item">
          <Text>Photograph a question and Aori writes the full working here.</Text>
          <Button onPress={() => router.replace("/")}>Back to Aori</Button>
        </View>
      )}
    </ScrollView>
  );
}
