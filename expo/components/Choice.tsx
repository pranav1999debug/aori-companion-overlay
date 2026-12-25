import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { cn } from "@/lib/utils";

type ChoiceProps<T extends string> = {
  label: string;
  options: readonly { value: T; label: string; detail?: string }[];
  value: string;
  onChange: (value: T) => void;
};

/** One choice out of a short fixed set, each option a full-width row. */
export function Choice<T extends string>({ label, options, value, onChange }: ChoiceProps<T>) {
  return (
    <View className="gap-stack">
      <Text variant="subtitle">{label}</Text>
      <View accessibilityRole="radiogroup" className="gap-stack">
        {options.map((option) => {
          const chosen = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: chosen }}
              onPress={() => onChange(option.value)}
              className={cn(
                "min-h-[52px] justify-center rounded-control border px-4 py-2 active:opacity-70",
                chosen ? "border-primary bg-primary" : "border-border bg-card",
              )}
            >
              <Text className={cn("font-semibold", chosen ? "text-primary-foreground" : "text-foreground")}>
                {option.label}
              </Text>
              {option.detail ? (
                <Text className={cn("text-sm", chosen ? "text-primary-foreground" : "text-muted-foreground")}>
                  {option.detail}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
