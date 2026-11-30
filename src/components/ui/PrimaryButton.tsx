import React from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  type PressableProps,
} from "react-native";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PrimaryButtonProps extends Omit<PressableProps, "children"> {
  label: string;
  loading?: boolean;
  variant?: "accent" | "ghost";
  className?: string;
}

export function PrimaryButton({
  label,
  loading = false,
  disabled = false,
  variant = "accent",
  className = "",
  onPress,
  ...rest
}: PrimaryButtonProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isDisabled = disabled || loading;

  const handlePressIn = () => {
    if (!isDisabled) {
      scale.set(withSpring(0.97, { damping: 18, stiffness: 280 }));
    }
  };

  const handlePressOut = () => {
    scale.set(withSpring(1, { damping: 18, stiffness: 280 }));
  };

  const handlePress: PressableProps["onPress"] = (event) => {
    if (isDisabled) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.(event);
  };

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={animatedStyle}
      className={`min-h-[50px] flex-row items-center justify-center rounded-2xl px-5 py-3.5 ${
        variant === "accent"
          ? "bg-accent"
          : "border border-white/15 bg-white/10"
      } ${isDisabled ? "opacity-50" : "opacity-100"} ${className}`}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text className="text-base font-semibold tracking-wide text-white">
          {label}
        </Text>
      )}
    </AnimatedPressable>
  );
}
