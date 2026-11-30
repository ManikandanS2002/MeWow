import { initializePrivacyFirstAds, shouldShowAds } from "@/services/ads";
import { entitlementsFromTier, useAuthStore } from "@/stores/useAuthStore";
import { DEFAULT_ACCENT_COLOR, useThemeStore } from "@/stores/useThemeStore";

jest.mock("nativewind", () => ({
  vars: (obj: Record<string, string>) => obj,
}));

jest.mock("react-native", () => ({
  Platform: { OS: "ios" },
}));

const mockSetRequestConfiguration = jest.fn().mockResolvedValue(undefined);
const mockInitialize = jest.fn().mockResolvedValue(undefined);

jest.mock("react-native-google-mobile-ads", () => ({
  __esModule: true,
  default: () => ({
    setRequestConfiguration: mockSetRequestConfiguration,
    initialize: mockInitialize,
  }),
  MaxAdContentRating: { G: "G" },
  TestIds: { ADAPTIVE_BANNER: "ca-app-pub-3940256099942544/9214589741" },
}));

const keychainMemory = new Map<string, string>();
jest.mock("react-native-keychain", () => ({
  ACCESSIBLE: { WHEN_UNLOCKED_THIS_DEVICE_ONLY: "WHEN_UNLOCKED_THIS_DEVICE_ONLY" },
  setGenericPassword: jest.fn(async (_k: string, value: string, opts?: { service?: string }) => {
    keychainMemory.set(opts?.service ?? "default", value);
    return { service: opts?.service ?? "default", storage: "keychain" };
  }),
  getGenericPassword: jest.fn(async (opts?: { service?: string }) => {
    const val = keychainMemory.get(opts?.service ?? "default");
    return val ? { username: "local", password: val } : false;
  }),
  resetGenericPassword: jest.fn(async (opts?: { service?: string }) => {
    keychainMemory.delete(opts?.service ?? "default");
    return true;
  }),
}));

const mockHasHardware = jest.fn().mockResolvedValue(true);
const mockIsEnrolled = jest.fn().mockResolvedValue(true);
const mockSupportedTypes = jest.fn().mockResolvedValue([2]);
const mockAuthenticate = jest.fn().mockResolvedValue({ success: true });

jest.mock("expo-local-authentication", () => ({
  AuthenticationType: { FINGERPRINT: 1, FACIAL_RECOGNITION: 2 },
  hasHardwareAsync: () => mockHasHardware(),
  isEnrolledAsync: () => mockIsEnrolled(),
  supportedAuthenticationTypesAsync: () => mockSupportedTypes(),
  authenticateAsync: () => mockAuthenticate(),
}));

describe("Phase 1: Theme Store", () => {
  beforeEach(() => {
    useThemeStore.getState().resetAccentColor();
  });

  it("defaults to dark mode and Indigo accent", () => {
    const state = useThemeStore.getState();
    expect(state.colorScheme).toBe("dark");
    expect(state.accentColor).toBe(DEFAULT_ACCENT_COLOR);
  });

  it("normalizes valid hex colors and ignores invalid ones", () => {
    useThemeStore.getState().setAccentColor("#10b981");
    expect(useThemeStore.getState().accentColor).toBe("#10B981");

    useThemeStore.getState().setAccentColor("not-a-hex");
    expect(useThemeStore.getState().accentColor).toBe("#10B981");
  });
});

describe("Phase 1: Auth Store & Biometrics", () => {
  beforeEach(async () => {
    keychainMemory.clear();
    await useAuthStore.getState().signOut();
    mockAuthenticate.mockResolvedValue({ success: true });
  });

  it("unlocks via biometrics when hardware and enrollment are present", async () => {
    await useAuthStore.getState().initializeAuth();
    expect(useAuthStore.getState().biometricCapability.label).toBe("Face ID");

    const ok = await useAuthStore.getState().unlockWithBiometrics();
    expect(ok).toBe(true);
    expect(useAuthStore.getState().isLocked).toBe(false);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });

  it("sets up and verifies local passcode via Keychain", async () => {
    const tooShort = await useAuthStore.getState().setupPasscodeAndUnlock("12");
    expect(tooShort).toBe(false);
    expect(useAuthStore.getState().isLocked).toBe(true);

    const saved = await useAuthStore.getState().setupPasscodeAndUnlock("2468");
    expect(saved).toBe(true);
    expect(useAuthStore.getState().isLocked).toBe(false);

    useAuthStore.getState().lockApp();
    expect(useAuthStore.getState().isLocked).toBe(true);

    const wrong = await useAuthStore.getState().unlockWithPasscode("0000");
    expect(wrong).toBe(false);
    expect(useAuthStore.getState().isLocked).toBe(true);

    const right = await useAuthStore.getState().unlockWithPasscode("2468");
    expect(right).toBe(true);
    expect(useAuthStore.getState().isLocked).toBe(false);
  });
});

describe("Phase 1: Privacy-First Ads & Entitlements", () => {
  it("hides ads for Pro and Duo entitlements, shows for Free", () => {
    expect(shouldShowAds(entitlementsFromTier("free"))).toBe(true);
    expect(shouldShowAds(entitlementsFromTier("pro"))).toBe(false);
    expect(shouldShowAds(entitlementsFromTier("duo"))).toBe(false);
  });

  it("configures AdMob with privacy-safe defaults", async () => {
    await initializePrivacyFirstAds();
    expect(mockSetRequestConfiguration).toHaveBeenCalledWith({
      maxAdContentRating: "G",
      tagForChildDirectedTreatment: false,
      tagForUnderAgeOfConsent: false,
    });
    expect(mockInitialize).toHaveBeenCalledTimes(1);
  });
});
