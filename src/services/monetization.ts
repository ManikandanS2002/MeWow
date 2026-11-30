import { Platform } from "react-native";
import Purchases, { type CustomerInfo } from "react-native-purchases";
import { useAuthStore } from "@/stores/useAuthStore";
import type { SubscriptionTier } from "@/types/phase1";

let revenueCatConfigured = false;

export function resolveTierFromCustomerInfo(
  info: CustomerInfo
): SubscriptionTier {
  const active = info.entitlements.active;
  if (active.duo) return "duo";
  if (active.pro) return "pro";
  return "free";
}

export async function initializeRevenueCat(appUserId?: string): Promise<boolean> {
  if (revenueCatConfigured) return true;

  const apiKey =
    Platform.OS === "ios"
      ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY
      : process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;

  if (!apiKey) {
    return false;
  }

  Purchases.configure({
    apiKey,
    appUserID: appUserId,
  });
  revenueCatConfigured = true;
  await syncRevenueCatEntitlements();
  return true;
}

export async function syncRevenueCatEntitlements(): Promise<SubscriptionTier> {
  if (!revenueCatConfigured) {
    return useAuthStore.getState().entitlements.tier;
  }

  const info = await Purchases.getCustomerInfo();
  const tier = resolveTierFromCustomerInfo(info);
  useAuthStore.getState().setEntitlements(tier);
  return tier;
}

export async function restoreRevenueCatPurchases(): Promise<SubscriptionTier> {
  if (!revenueCatConfigured) {
    return useAuthStore.getState().entitlements.tier;
  }

  const info = await Purchases.restorePurchases();
  const tier = resolveTierFromCustomerInfo(info);
  useAuthStore.getState().setEntitlements(tier);
  return tier;
}
