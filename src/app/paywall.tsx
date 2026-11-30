import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { GlassCard } from "@/components/ui/GlassCard";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { restoreRevenueCatPurchases } from "@/services/monetization";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCreditsStore } from "@/stores/useCreditsStore";
import type { SubscriptionTier } from "@/types/phase1";

interface TierPlan {
  tier: SubscriptionTier;
  name: string;
  price: string;
  badge?: string;
  features: string[];
}

const PLANS: TierPlan[] = [
  {
    tier: "free",
    name: "Free",
    price: "$0 / mo",
    features: [
      "Local-first SQLite & E2EE Notes",
      "20 AI Credits / month",
      "Non-Personalized Privacy Ads",
    ],
  },
  {
    tier: "pro",
    name: "LifeOS Pro",
    price: "$6.99 / mo",
    badge: "Most Popular",
    features: [
      "Zero Ads everywhere",
      "Unlimited AI Credits (Edge Function)",
      "Priority PowerSync Cloud Backup",
    ],
  },
  {
    tier: "duo",
    name: "LifeOS Duo",
    price: "$9.99 / mo",
    badge: "2 Seats",
    features: [
      "Everything in Pro for 2 members",
      "Shared E2EE Workspaces & Debt Ledger",
      "Zero Ads & Unlimited AI Credits",
    ],
  },
];

export default function PaywallScreen() {
  const { entitlements, setEntitlements } = useAuthStore();
  const creditsRemaining = useCreditsStore((s) => s.creditsRemaining);

  const handleSelectPlan = (tier: SubscriptionTier) => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setEntitlements(tier);
    router.back();
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <ScrollView
        contentContainerClassName="px-5 pb-10 pt-4"
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-5 flex-row items-center justify-between">
          <Pressable
            onPress={() => router.back()}
            className="flex-row items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-3.5 py-2"
          >
            <Ionicons name="close" size={18} color="#FFFFFF" />
            <Text className="text-sm font-semibold text-white">Close</Text>
          </Pressable>

          <Text className="text-xs font-semibold uppercase tracking-wider text-accent">
            {entitlements.pro ? "Unlimited AI" : `${creditsRemaining} AI Credits Left`}
          </Text>
        </View>

        <Text className="text-2xl font-bold text-white">
          Privacy-First Upgrades
        </Text>
        <Text className="mt-1 mb-5 text-sm text-white/60">
          We monetize via subscriptions, never by selling your data.
        </Text>

        <View className="gap-4">
          {PLANS.map((plan) => {
            const active = entitlements.tier === plan.tier;
            return (
              <GlassCard key={plan.tier} highlighted={active || plan.tier === "pro"}>
                <View className="flex-row items-center justify-between">
                  <Text className="text-lg font-bold text-white">
                    {plan.name}
                  </Text>
                  {plan.badge ? (
                    <View className="rounded-full bg-accent/25 px-2.5 py-0.5">
                      <Text className="text-[10px] font-semibold uppercase tracking-wider text-accent">
                        {plan.badge}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Text className="mt-1 text-2xl font-bold text-accent">
                  {plan.price}
                </Text>

                <View className="my-3 gap-1.5">
                  {plan.features.map((feat) => (
                    <View key={feat} className="flex-row items-center gap-2">
                      <Ionicons
                        name="checkmark-circle"
                        size={16}
                        color="#10B981"
                      />
                      <Text className="text-xs text-white/80">{feat}</Text>
                    </View>
                  ))}
                </View>

                <PrimaryButton
                  label={active ? "Current Plan" : `Choose ${plan.name}`}
                  variant={active ? "ghost" : "accent"}
                  disabled={active}
                  onPress={() => handleSelectPlan(plan.tier)}
                />
              </GlassCard>
            );
          })}
        </View>

        <PrimaryButton
          label="Restore Purchases"
          variant="ghost"
          className="mt-5"
          onPress={() => void restoreRevenueCatPurchases()}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
