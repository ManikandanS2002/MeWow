import React, { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { SafeAreaView } from "react-native-safe-area-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecureInput } from "@/components/ui/SecureInput";
import { useAuthStore } from "@/stores/useAuthStore";

export function LockScreen() {
  const {
    biometricCapability,
    hasLocalPasscode,
    isAuthenticating,
    authError,
    initializeAuth,
    unlockWithBiometrics,
    unlockWithPasscode,
    setupPasscodeAndUnlock,
  } = useAuthStore();

  const [passcode, setPasscode] = useState("");

  useEffect(() => {
    void initializeAuth();
  }, [initializeAuth]);

  const handleBiometricUnlock = async () => {
    const ok = await unlockWithBiometrics();
    void Haptics.notificationAsync(
      ok
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Error
    );
  };

  const handlePasscodeSubmit = async () => {
    const ok = hasLocalPasscode
      ? await unlockWithPasscode(passcode)
      : await setupPasscodeAndUnlock(passcode);

    void Haptics.notificationAsync(
      ok
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Error
    );

    if (ok) {
      setPasscode("");
    }
  };

  const canUseBiometrics =
    biometricCapability.isAvailable && biometricCapability.isEnrolled;

  return (
    <SafeAreaView className="flex-1 justify-center bg-canvas px-6">
      <View className="mb-8 items-center">
        <View className="mb-4 h-16 w-16 items-center justify-center rounded-3xl border border-accent/40 bg-accent/20">
          <Ionicons name="shield-checkmark" size={32} color="#FFFFFF" />
        </View>
        <Text className="text-3xl font-bold tracking-tight text-white">
          LifeOS
        </Text>
        <Text className="mt-1.5 text-center text-sm text-white/60">
          Zero-Knowledge · Local-First Personal Vault
        </Text>
      </View>

      <GlassCard highlighted>
        <Text className="mb-1 text-lg font-semibold text-white">
          {hasLocalPasscode ? "Unlock Workspace" : "Create Vault Passcode"}
        </Text>
        <Text className="mb-5 text-sm text-white/60">
          {hasLocalPasscode
            ? "Authenticate with biometrics or your device-bound passcode."
            : "Set a local passcode stored in hardware-backed Keychain."}
        </Text>

        <SecureInput
          label={hasLocalPasscode ? "Vault Passcode" : "New Passcode (4+ chars)"}
          placeholder="Enter passcode"
          value={passcode}
          onChangeText={setPasscode}
          error={authError}
          onSubmitEditing={() => void handlePasscodeSubmit()}
          containerClassName="mb-4"
        />

        <PrimaryButton
          label={hasLocalPasscode ? "Unlock with Passcode" : "Save & Unlock"}
          onPress={() => void handlePasscodeSubmit()}
          loading={isAuthenticating}
        />

        {canUseBiometrics ? (
          <PrimaryButton
            label={`Unlock with ${biometricCapability.label}`}
            variant="ghost"
            className="mt-3"
            onPress={() => void handleBiometricUnlock()}
            loading={isAuthenticating}
          />
        ) : null}
      </GlassCard>
    </SafeAreaView>
  );
}
