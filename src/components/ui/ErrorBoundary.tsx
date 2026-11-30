import React from "react";
import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { PrimaryButton } from "@/components/ui/PrimaryButton";

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    // Intentionally omit logging error payloads or PII in production
  }

  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView className="flex-1 justify-center bg-canvas px-6">
          <GlassCard highlighted>
            <Text className="text-lg font-bold text-white">
              Something went wrong
            </Text>
            <Text className="mt-2 mb-4 text-sm text-white/65">
              LifeOS paused safely to protect your encrypted workspace.
            </Text>
            <View>
              <PrimaryButton
                label="Recover Workspace"
                onPress={() => this.setState({ hasError: false })}
              />
            </View>
          </GlassCard>
        </SafeAreaView>
      );
    }

    return this.props.children;
  }
}
