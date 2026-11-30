import React, { useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import Animated, { FadeIn, LinearTransition } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { PrivacyBannerAd } from "@/components/ads/PrivacyBannerAd";
import { BentoGrid } from "@/components/dashboard/BentoGrid";
import {
  type ActiveEntrySheet,
  QuickEntrySheets,
} from "@/components/dashboard/QuickEntrySheets";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SkeletonCard } from "@/components/ui/SkeletonCard";
import { InviteMemberSheet } from "@/components/workspace/InviteMemberSheet";
import { WorkspaceSwitcherSheet } from "@/components/workspace/WorkspaceSwitcherSheet";
import { useAuthStore } from "@/stores/useAuthStore";
import { useCoreModulesStore } from "@/stores/useCoreModulesStore";
import { useCreditsStore } from "@/stores/useCreditsStore";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useThemeStore } from "@/stores/useThemeStore";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";

export default function HomeScreen() {
  const accentColor = useThemeStore((s) => s.accentColor);
  const { entitlements, lockApp } = useAuthStore();
  const creditsRemaining = useCreditsStore((s) => s.creditsRemaining);
  const { workspaces, activeWorkspaceId, syncStatus, refreshSync } =
    useWorkspaceStore();
  const {
    tasks,
    notes,
    reminders,
    isLoading: coreLoading,
    loadWorkspaceData,
    addTask,
    toggleTask,
    deleteTask,
    addNote,
    deleteNote,
    addReminder,
    deleteReminder,
  } = useCoreModulesStore();
  const { transactions, debts, loadFinanceData } = useFinanceStore();

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [entrySheet, setEntrySheet] = useState<ActiveEntrySheet>(null);
  const [refreshing, setRefreshing] = useState(false);

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId);
  const totalEmiCents = debts
    .filter((d) => d.remainingCents > 0)
    .reduce((sum, d) => sum + d.emiCents, 0);
  const totalSpentCents = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amountCents, 0);

  useEffect(() => {
    if (activeWorkspaceId) {
      void loadWorkspaceData(activeWorkspaceId);
      void loadFinanceData(activeWorkspaceId);
    }
  }, [activeWorkspaceId, loadWorkspaceData, loadFinanceData]);

  const handleRefresh = async () => {
    setRefreshing(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await refreshSync();
    if (activeWorkspaceId) {
      await Promise.all([
        loadWorkspaceData(activeWorkspaceId),
        loadFinanceData(activeWorkspaceId),
      ]);
    }
    setRefreshing(false);
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <ScrollView
        contentContainerClassName="px-5 pb-10 pt-4"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={accentColor}
          />
        }
      >
        <View className="mb-4 flex-row items-center justify-between">
          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              setSwitcherOpen(true);
            }}
            className="flex-row items-center gap-2.5 rounded-2xl border border-white/15 bg-white/5 px-3.5 py-2"
          >
            <View
              style={{ backgroundColor: accentColor }}
              className="h-3 w-3 rounded-full"
            />
            <Text className="text-sm font-semibold text-white">
              {activeWorkspace?.name ?? "Select Workspace"}
            </Text>
            <Ionicons
              name="chevron-down"
              size={16}
              color="rgba(255,255,255,0.65)"
            />
          </Pressable>

          <View className="flex-row items-center gap-2">
            {activeWorkspace?.isShared ? (
              <Pressable
                onPress={() => setInviteOpen(true)}
                className="rounded-full border border-accent/40 bg-accent/15 px-3 py-1.5"
              >
                <Text className="text-[11px] font-semibold text-accent">
                  Invite
                </Text>
              </Pressable>
            ) : null}

            <PrimaryButton
              label="Lock"
              variant="ghost"
              onPress={lockApp}
              className="min-h-[38px] px-3.5 py-1.5"
            />
          </View>
        </View>

        {/* Status & AI Credits Bar */}
        <View className="mb-4 flex-row items-center justify-between">
          <View className="rounded-full border border-white/10 bg-white/5 px-3 py-1">
            <Text className="text-[10px] font-semibold uppercase tracking-wider text-white/60">
              Sync: {syncStatus}
            </Text>
          </View>

          <Pressable
            onPress={() => router.push("/paywall")}
            className="flex-row items-center gap-1.5 rounded-full border border-accent/40 bg-accent/15 px-3 py-1"
          >
            <Ionicons name="sparkles" size={12} color={accentColor} />
            <Text className="text-[11px] font-semibold text-white">
              {entitlements.pro
                ? `${entitlements.tier.toUpperCase()} · Unlimited AI`
                : `${creditsRemaining} AI Credits · Upgrade`}
            </Text>
          </Pressable>
        </View>

        {coreLoading ? (
          <View className="gap-4">
            <SkeletonCard lines={2} />
            <SkeletonCard lines={3} />
          </View>
        ) : (
          <Animated.View
            key={activeWorkspaceId ?? "default"}
            entering={FadeIn.duration(220)}
            layout={LinearTransition.springify()}
          >
            <BentoGrid
              tasks={tasks}
              notes={notes}
              reminders={reminders}
              totalEmiCents={totalEmiCents}
              totalSpentCents={totalSpentCents}
              onOpenFinance={() => router.push("/finance")}
              onToggleTask={(id) => void toggleTask(id)}
              onDeleteTask={(id) => void deleteTask(id)}
              onDeleteNote={(id) => void deleteNote(id)}
              onDeleteReminder={(id) => void deleteReminder(id)}
              onOpenNewTask={() => setEntrySheet("task")}
              onOpenNewNote={() => setEntrySheet("note")}
              onOpenNewReminder={() => setEntrySheet("reminder")}
            />
          </Animated.View>
        )}

        <PrivacyBannerAd placement="dashboard" />
      </ScrollView>

      <WorkspaceSwitcherSheet
        visible={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
      />

      <InviteMemberSheet
        visible={inviteOpen}
        workspaceId={activeWorkspaceId}
        workspaceName={activeWorkspace?.name ?? "Shared Workspace"}
        onClose={() => setInviteOpen(false)}
      />

      <QuickEntrySheets
        activeSheet={entrySheet}
        onClose={() => setEntrySheet(null)}
        onCreateTask={async (title) => {
          if (activeWorkspaceId) {
            await addTask(activeWorkspaceId, title);
          }
        }}
        onCreateNote={async (title, content) => {
          if (activeWorkspaceId) {
            await addNote(activeWorkspaceId, title, content);
          }
        }}
        onCreateReminder={async (title, freq) => {
          if (activeWorkspaceId) {
            await addReminder(activeWorkspaceId, title, freq);
          }
        }}
      />
    </SafeAreaView>
  );
}
