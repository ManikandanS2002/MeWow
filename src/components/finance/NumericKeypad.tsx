import React from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

const KEYS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  [".", "0", "backspace"],
] as const;

export function appendKeypadChar(current: string, key: string): string {
  if (key === "backspace") {
    return current.length <= 1 ? "0" : current.slice(0, -1);
  }

  if (key === ".") {
    if (current.includes(".")) return current;
    return `${current}.`;
  }

  const [, decimals] = current.split(".");
  if (decimals && decimals.length >= 2) {
    return current;
  }

  if (current === "0") {
    return key;
  }

  if (current.length >= 10) {
    return current;
  }

  return `${current}${key}`;
}

export function parseAmountToCents(amountText: string): number {
  const num = Number.parseFloat(amountText);
  if (!Number.isFinite(num) || num <= 0) {
    return 0;
  }
  return Math.round(num * 100);
}

export interface NumericKeypadProps {
  value: string;
  onChange: (next: string) => void;
}

export function NumericKeypad({ value, onChange }: NumericKeypadProps) {
  const handleKeyPress = (key: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onChange(appendKeypadChar(value, key));
  };

  return (
    <View className="gap-2">
      <View className="mb-2 items-center rounded-2xl border border-white/15 bg-white/5 py-3">
        <Text className="text-xs uppercase tracking-widest text-white/50">
          Amount
        </Text>
        <Text className="mt-1 text-3xl font-bold tracking-tight text-white">
          ${value}
        </Text>
      </View>

      {KEYS.map((row, rowIdx) => (
        <View key={rowIdx} className="flex-row gap-2">
          {row.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={key === "backspace" ? "Backspace" : key}
              onPress={() => handleKeyPress(key)}
              className="h-12 flex-1 items-center justify-center rounded-2xl border border-white/10 bg-white/5 active:bg-white/15"
            >
              {key === "backspace" ? (
                <Ionicons name="backspace-outline" size={20} color="#FFFFFF" />
              ) : (
                <Text className="text-lg font-semibold text-white">{key}</Text>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}
