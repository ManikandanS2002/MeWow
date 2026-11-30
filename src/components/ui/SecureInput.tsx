import React, { useState } from "react";
import {
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

export interface SecureInputProps extends TextInputProps {
  label?: string;
  error?: string | null;
  containerClassName?: string;
}

export function SecureInput({
  label,
  error,
  secureTextEntry = true,
  containerClassName = "",
  onFocus,
  onBlur,
  ...rest
}: SecureInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [isHidden, setIsHidden] = useState(secureTextEntry);

  const toggleVisibility = () => {
    void Haptics.selectionAsync();
    setIsHidden((prev) => !prev);
  };

  return (
    <View className={`w-full ${containerClassName}`}>
      {label ? (
        <Text className="mb-2 text-xs font-medium uppercase tracking-wider text-white/70">
          {label}
        </Text>
      ) : null}

      <View
        className={`flex-row items-center rounded-2xl border px-4 py-3 ${
          error
            ? "border-rose-500/80 bg-rose-950/20"
            : isFocused
              ? "border-accent bg-white/10"
              : "border-white/15 bg-white/5"
        }`}
      >
        <TextInput
          placeholderTextColor="rgba(255,255,255,0.4)"
          secureTextEntry={isHidden}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          textContentType="none"
          importantForAutofill="no"
          className="flex-1 text-base text-white"
          onFocus={(e) => {
            setIsFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />

        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isHidden ? "Show input" : "Hide input"}
            onPress={toggleVisibility}
            hitSlop={10}
            className="ml-2"
          >
            <Ionicons
              name={isHidden ? "eye-off-outline" : "eye-outline"}
              size={20}
              color="rgba(255,255,255,0.65)"
            />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Text className="mt-1.5 text-xs text-rose-400">{error}</Text>
      ) : null}
    </View>
  );
}
