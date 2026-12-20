import { SymbolView } from "expo-symbols";
import { Pressable } from "react-native";

import { symbolProps } from "@/lib/symbols";
import { cn } from "@/lib/utils";

type IconButtonProps = {
  icon: Parameters<typeof symbolProps>[0];
  label: string;
  onPress: () => void;
  color: string;
  disabled?: boolean;
  className?: string;
};

/** A round 48 pt icon button; its fill comes from the caller's className. */
export function IconButton({ icon, label, onPress, color, disabled, className }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      className={cn("min-h-[48px] min-w-[48px] items-center justify-center rounded-full active:opacity-70", className)}
    >
      <SymbolView {...symbolProps(icon)} size={22} tintColor={color} />
    </Pressable>
  );
}
