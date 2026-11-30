import * as LocalAuthentication from "expo-local-authentication";
import type { BiometricCapability } from "@/types/phase1";

export async function getBiometricCapability(): Promise<BiometricCapability> {
  const [hasHardware, isEnrolled, supportedTypes] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
    LocalAuthentication.supportedAuthenticationTypesAsync(),
  ]);

  let label = "Biometrics";
  if (
    supportedTypes.includes(
      LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION
    )
  ) {
    label = "Face ID";
  } else if (
    supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)
  ) {
    label = "Touch ID / Fingerprint";
  }

  return {
    isAvailable: hasHardware,
    isEnrolled,
    label,
  };
}

export async function authenticateWithBiometrics(
  promptMessage = "Unlock LifeOS"
): Promise<{ success: boolean; error?: string }> {
  try {
    const capability = await getBiometricCapability();
    if (!capability.isAvailable || !capability.isEnrolled) {
      return {
        success: false,
        error: "Biometric authentication is not set up on this device.",
      };
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      fallbackLabel: "Use Passcode",
      disableDeviceFallback: false,
      cancelLabel: "Cancel",
    });

    if (result.success) {
      return { success: true };
    }

    return {
      success: false,
      error: result.error ?? "Authentication cancelled",
    };
  } catch {
    return {
      success: false,
      error: "Biometric authentication failed unexpectedly.",
    };
  }
}
