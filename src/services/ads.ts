import { Platform } from "react-native";
import mobileAds, {
  MaxAdContentRating,
  TestIds,
} from "react-native-google-mobile-ads";
import type { Entitlements } from "@/types/phase1";

let isInitialized = false;

export function shouldShowAds(entitlements: Entitlements): boolean {
  return !entitlements.pro && !entitlements.duo;
}

export function getBannerAdUnitId(): string {
  if (__DEV__) {
    return TestIds.ADAPTIVE_BANNER;
  }

  const productionId =
    Platform.OS === "ios"
      ? process.env.EXPO_PUBLIC_ADMOB_IOS_BANNER_ID
      : process.env.EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID;

  return productionId ?? TestIds.ADAPTIVE_BANNER;
}

export async function initializePrivacyFirstAds(): Promise<void> {
  if (isInitialized) {
    return;
  }

  await mobileAds().setRequestConfiguration({
    maxAdContentRating: MaxAdContentRating.G,
    tagForChildDirectedTreatment: false,
    tagForUnderAgeOfConsent: false,
  });

  await mobileAds().initialize();
  isInitialized = true;
}
