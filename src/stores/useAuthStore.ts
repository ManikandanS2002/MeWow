import { create } from "zustand";
import {
  authenticateWithBiometrics,
  getBiometricCapability,
} from "@/services/biometrics";
import { deleteSecret, readSecret, saveSecret } from "@/services/keychain";
import type {
  BiometricCapability,
  Entitlements,
  SubscriptionTier,
} from "@/types/phase1";

const PASSCODE_STORAGE_KEY = "local_passcode";

export interface AuthState {
  isAuthenticated: boolean;
  isLocked: boolean;
  isAuthenticating: boolean;
  userId: string | null;
  email: string | null;
  entitlements: Entitlements;
  biometricCapability: BiometricCapability;
  hasLocalPasscode: boolean;
  authError: string | null;

  initializeAuth: () => Promise<void>;
  unlockWithBiometrics: () => Promise<boolean>;
  setupPasscodeAndUnlock: (passcode: string) => Promise<boolean>;
  unlockWithPasscode: (passcode: string) => Promise<boolean>;
  lockApp: () => void;
  setSessionUser: (userId: string, email: string) => void;
  setEntitlements: (tier: SubscriptionTier) => void;
  signOut: () => Promise<void>;
}

const DEFAULT_ENTITLEMENTS: Entitlements = {
  pro: false,
  duo: false,
  tier: "free",
};

export function entitlementsFromTier(tier: SubscriptionTier): Entitlements {
  return {
    pro: tier === "pro" || tier === "duo",
    duo: tier === "duo",
    tier,
  };
}

export const useAuthStore = create<AuthState>((set, get) => ({
  isAuthenticated: false,
  isLocked: true,
  isAuthenticating: false,
  userId: null,
  email: null,
  entitlements: DEFAULT_ENTITLEMENTS,
  biometricCapability: {
    isAvailable: false,
    isEnrolled: false,
    label: "Biometrics",
  },
  hasLocalPasscode: false,
  authError: null,

  initializeAuth: async () => {
    const [capability, storedPasscode] = await Promise.all([
      getBiometricCapability(),
      readSecret(PASSCODE_STORAGE_KEY),
    ]);

    set({
      biometricCapability: capability,
      hasLocalPasscode: Boolean(storedPasscode),
      authError: null,
    });
  },

  unlockWithBiometrics: async () => {
    set({ isAuthenticating: true, authError: null });
    const result = await authenticateWithBiometrics("Unlock your LifeOS Vault");
    if (result.success) {
      set({
        isAuthenticated: true,
        isLocked: false,
        isAuthenticating: false,
        authError: null,
      });
      return true;
    }

    set({
      isAuthenticating: false,
      authError: result.error ?? "Authentication failed",
    });
    return false;
  },

  setupPasscodeAndUnlock: async (passcode: string) => {
    const trimmed = passcode.trim();
    if (trimmed.length < 4) {
      set({ authError: "Passcode must be at least 4 characters." });
      return false;
    }

    const saved = await saveSecret(PASSCODE_STORAGE_KEY, trimmed);
    if (!saved) {
      set({ authError: "Could not store passcode securely in Keychain." });
      return false;
    }

    set({
      hasLocalPasscode: true,
      isAuthenticated: true,
      isLocked: false,
      authError: null,
    });
    return true;
  },

  unlockWithPasscode: async (passcode: string) => {
    const trimmed = passcode.trim();
    if (!trimmed) {
      set({ authError: "Enter your passcode to unlock." });
      return false;
    }

    const storedPasscode = await readSecret(PASSCODE_STORAGE_KEY);
    if (!storedPasscode) {
      return get().setupPasscodeAndUnlock(trimmed);
    }

    if (storedPasscode === trimmed) {
      set({
        isAuthenticated: true,
        isLocked: false,
        authError: null,
      });
      return true;
    }

    set({ authError: "Incorrect passcode. Please try again." });
    return false;
  },

  lockApp: () => {
    set({ isLocked: true, authError: null });
  },

  setSessionUser: (userId: string, email: string) => {
    set({ userId, email, isAuthenticated: true });
  },

  setEntitlements: (tier: SubscriptionTier) => {
    set({ entitlements: entitlementsFromTier(tier) });
  },

  signOut: async () => {
    await deleteSecret(PASSCODE_STORAGE_KEY);
    set({
      isAuthenticated: false,
      isLocked: true,
      userId: null,
      email: null,
      entitlements: DEFAULT_ENTITLEMENTS,
      hasLocalPasscode: false,
      authError: null,
    });
  },
}));
