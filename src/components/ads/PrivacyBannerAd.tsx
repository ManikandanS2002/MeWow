import React, { useEffect } from "react";
import { Text, View } from "react-native";
import { BannerAd, BannerAdSize } from "react-native-google-mobile-ads";
import {
  getBannerAdUnitId,
  initializePrivacyFirstAds,
  shouldShowAds,
} from "@/services/ads";
import { useAuthStore } from "@/stores/useAuthStore";

export interface PrivacyBannerAdProps {
  placement: "dashboard" | "finance";
}

export function PrivacyBannerAd({ placement }: PrivacyBannerAdProps) {
  const entitlements = useAuthStore((s) => s.entitlements);
  const visible = shouldShowAds(entitlements);

  useEffect(() => {
    if (visible) {
      void initializePrivacyFirstAds();
    }
  }, [visible]);

  if (!visible) {
    return null;
  }

  return (
    <View
      accessibilityLabel={`Sponsored banner (${placement})`}
      className="mt-4 items-center overflow-hidden rounded-2xl border border-white/10 bg-white/5 py-2"
    >
      <Text className="mb-1 text-[10px] uppercase tracking-widest text-white/40">
        Non-Personalized Ad · Zero Tracking
      </Text>
      <BannerAd
        unitId={getBannerAdUnitId()}
        size={BannerAdSize.BANNER}
        requestOptions={{
          requestNonPersonalizedAdsOnly: true,
        }}
      />
    </View>
  );
}
