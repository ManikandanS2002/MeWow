import React, { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { GlassCard } from "@/components/ui/GlassCard";

export interface SkeletonCardProps {
  lines?: number;
}

export function SkeletonCard({ lines = 3 }: SkeletonCardProps) {
  const opacity = useSharedValue(0.35);

  useEffect(() => {
    opacity.set(withRepeat(withTiming(0.75, { duration: 750 }), -1, true));
  }, [opacity]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <GlassCard>
      <Animated.View style={pulseStyle} className="gap-2.5">
        <View className="h-4 w-1/3 rounded-lg bg-white/15" />
        {Array.from({ length: lines }).map((_, idx) => (
          <View
            key={idx}
            className={`h-3 rounded-lg bg-white/10 ${
              idx === lines - 1 ? "w-2/3" : "w-full"
            }`}
          />
        ))}
      </Animated.View>
    </GlassCard>
  );
}
