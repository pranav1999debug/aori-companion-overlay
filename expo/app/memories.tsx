import { Image } from "expo-image";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { listMemories, type ListMemoriesOutput } from "@/lib/api.gen";

type Memory = ListMemoriesOutput["memories"][number];

const dayFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });

function Row({ memory }: { memory: Memory }) {
  return (
    <View className="flex-row gap-item px-margin py-stack">
      <Image
        source={{ uri: memory.imageUrl }}
        style={{ width: 96, height: 96, borderRadius: 12 }}
        contentFit="cover"
        transition={200}
        accessible={false}
        className="bg-muted"
      />
      <View className="flex-1 gap-inline">
        <Text variant="caption">
          {dayFormat.format(new Date(memory.capturedAt))}
          {memory.place ? `, ${memory.place}` : ""}
        </Text>
        <Text numberOfLines={4} className="text-[15px] leading-5">
          {memory.description || "No description was saved for this one."}
        </Text>
      </View>
    </View>
  );
}

function Skeleton() {
  return (
    <View accessibilityLabel="Loading memories">
      {[0, 1, 2, 3, 4].map((row) => (
        <View key={row} className="flex-row gap-item px-margin py-stack">
          <View className="h-[96px] w-[96px] rounded-control bg-muted" />
          <View className="flex-1 gap-stack pt-inline">
            <View className="h-[12px] w-1/3 rounded-full bg-muted" />
            <View className="h-[12px] w-full rounded-full bg-muted" />
            <View className="h-[12px] w-2/3 rounded-full bg-muted" />
          </View>
        </View>
      ))}
    </View>
  );
}

export default function MemoriesScreen() {
  const insets = useSafeAreaInsets();
  const [memories, setMemories] = useState<Memory[] | null>(null);
  const [nextBefore, setNextBefore] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const page = await listMemories();
      setMemories(page.memories);
      setNextBefore(page.nextBefore);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function more() {
    if (!nextBefore || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await listMemories({ before: nextBefore });
      setMemories((current) => [...(current ?? []), ...page.memories]);
      setNextBefore(page.nextBefore);
    } catch {
      // The list keeps what it has; scrolling to the end again retries.
    } finally {
      setLoadingMore(false);
    }
  }

  if (failed) {
    return (
      <View className="flex-1 items-center justify-center gap-item bg-background px-margin">
        <Text className="text-center">Your memories could not be loaded.</Text>
        <Button onPress={() => void load()}>Try again</Button>
      </View>
    );
  }

  if (!memories) {
    return (
      <View className="flex-1 bg-background pt-item">
        <Skeleton />
      </View>
    );
  }

  return (
    <FlatList
      className="flex-1 bg-background"
      data={memories}
      keyExtractor={(memory) => memory.id}
      renderItem={({ item }) => <Row memory={item} />}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingTop: 12, paddingBottom: insets.bottom + 24, flexGrow: 1 }}
      onEndReached={() => void more()}
      onEndReachedThreshold={0.4}
      ListEmptyComponent={
        <EmptyState
          title="No memories yet"
          description="Photos Aori saves when you ask her to look at something on the website appear here."
        />
      }
      ListFooterComponent={loadingMore ? <ActivityIndicator className="py-inset" /> : undefined}
    />
  );
}
