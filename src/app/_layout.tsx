import "../../global.css";
import React, { useEffect } from "react";
import { View } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LockScreen } from "@/components/auth/LockScreen";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { initializeRevenueCat } from "@/services/monetization";
import { useAuthStore } from "@/stores/useAuthStore";
import { getThemeVariables, useThemeStore } from "@/stores/useThemeStore";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";

export default function RootLayout() {
  const accentColor = useThemeStore((s) => s.accentColor);
  const isLocked = useAuthStore((s) => s.isLocked);
  const initializeAuth = useAuthStore((s) => s.initializeAuth);
  const loadWorkspaces = useWorkspaceStore((s) => s.loadWorkspaces);
  const refreshSync = useWorkspaceStore((s) => s.refreshSync);

  useEffect(() => {
    void initializeAuth();
    void initializeRevenueCat();
    void loadWorkspaces().then(() => refreshSync());
  }, [initializeAuth, loadWorkspaces, refreshSync]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <View
            style={[{ flex: 1 }, getThemeVariables(accentColor)]}
            className="dark flex-1 bg-canvas"
          >
            <StatusBar style="light" />
            {isLocked ? (
              <LockScreen />
            ) : (
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: "#090B10" },
                }}
              />
            )}
          </View>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
