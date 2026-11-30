import React from "react";
import { View, type ViewProps } from "react-native";
import { BlurView } from "expo-blur";

export interface GlassCardProps extends ViewProps {
  intensity?: number;
  highlighted?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function GlassCard({
  intensity = 28,
  highlighted = false,
  className = "",
  style,
  children,
  ...rest
}: GlassCardProps) {
  return (
    <View
      className={`overflow-hidden rounded-3xl border ${
        highlighted ? "border-accent/60" : "border-white/15"
      } bg-surface ${className}`}
      style={style}
      {...rest}
    >
      <BlurView
        intensity={intensity}
        tint="dark"
        className="w-full p-4"
      >
        {children}
      </BlurView>
    </View>
  );
}
