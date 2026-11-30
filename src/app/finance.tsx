import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { PrivacyBannerAd } from "@/components/ads/PrivacyBannerAd";
import { FinanceChartCard } from "@/components/finance/FinanceChartCard";
import {
  FinanceEntrySheet,
  type FinanceSheetMode,
} from "@/components/finance/FinanceEntrySheet";
import { GlassCard } from "@/components/ui/GlassCard";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { formatCents } from "@/services/financeMath";
import { useFinanceStore } from "@/stores/useFinanceStore";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";

export default function FinanceScreen() {
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const {
    transactions,
    debts,
    ledger,
    loadFinanceData,
    addTransaction,
    addDebt,
    recordDebtRepayment,
  } = useFinanceStore();

  const [sheetMode, setSheetMode] = useState<FinanceSheetMode>(null);

  useEffect(() => {
    if (activeWorkspaceId) {
      void loadFinanceData(activeWorkspaceId);
    }
  }, [activeWorkspaceId, loadFinanceData]);

  const totalSpentCents = transactions
    .filter((t) => t.type === "expense")
    .reduce((acc, t) => acc + t.amountCents, 0);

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
            <Ionicons name="arrow-back" size={18} color="#FFFFFF" />
            <Text className="text-sm font-semibold text-white">Dashboard</Text>
          </Pressable>

          <Text className="text-sm font-semibold text-white/70">
            Spent: {formatCents(totalSpentCents)}
          </Text>
        </View>

        <View className="mb-4 flex-row gap-3">
          <PrimaryButton
            label="+ Expense"
            onPress={() => setSheetMode("expense")}
            className="flex-1"
          />
          <PrimaryButton
            label="+ Add Debt"
            variant="ghost"
            onPress={() => setSheetMode("debt")}
            className="flex-1"
          />
        </View>

        <View className="mb-4">
          <FinanceChartCard transactions={transactions} />
        </View>

        {/* Debts & EMI Ledger */}
        <GlassCard className="mb-4">
          <Text className="mb-3 text-base font-semibold text-white">
            Active Debts & EMIs
          </Text>
          {debts.length === 0 ? (
            <Text className="text-xs text-white/50">
              No active debts. Add one to track EMI & principal paydown.
            </Text>
          ) : (
            <View className="gap-3">
              {debts.map((debt) => (
                <View
                  key={debt.id}
                  className="rounded-2xl border border-white/10 bg-white/5 p-3.5"
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="text-sm font-semibold text-white">
                      {debt.title}
                    </Text>
                    <Text className="text-xs font-semibold text-accent">
                      EMI {formatCents(debt.emiCents)}/mo
                    </Text>
                  </View>
                  <Text className="mt-1 text-xs text-white/60">
                    Remaining: {formatCents(debt.remainingCents)} of{" "}
                    {formatCents(debt.principalCents)}
                  </Text>
                  {debt.remainingCents > 0 ? (
                    <PrimaryButton
                      label={`Pay EMI (${formatCents(Math.min(debt.emiCents, debt.remainingCents))})`}
                      variant="ghost"
                      className="mt-3 min-h-[40px] py-2"
                      onPress={() => {
                        void Haptics.notificationAsync(
                          Haptics.NotificationFeedbackType.Success
                        );
                        void recordDebtRepayment(
                          debt.id,
                          Math.min(debt.emiCents, debt.remainingCents)
                        );
                      }}
                    />
                  ) : (
                    <Text className="mt-2 text-xs font-semibold text-emerald-400">
                      Paid Off
                    </Text>
                  )}
                </View>
              ))}
            </View>
          )}
        </GlassCard>

        {/* Recent Debt Ledger */}
        {ledger.length > 0 ? (
          <GlassCard className="mb-4">
            <Text className="mb-3 text-base font-semibold text-white">
              Debt Ledger
            </Text>
            <View className="gap-2">
              {ledger.slice(0, 5).map((entry) => (
                <View
                  key={entry.id}
                  className="flex-row items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2"
                >
                  <Text className="text-xs text-white/80">
                    Principal {formatCents(entry.principalPaidCents)} · Interest{" "}
                    {formatCents(entry.interestPaidCents)}
                  </Text>
                  <Text className="text-xs font-semibold text-accent">
                    {formatCents(entry.paymentCents)}
                  </Text>
                </View>
              ))}
            </View>
          </GlassCard>
        ) : null}

        <PrivacyBannerAd placement="finance" />
      </ScrollView>

      <FinanceEntrySheet
        mode={sheetMode}
        onClose={() => setSheetMode(null)}
        onAddExpense={async (amountCents, category, note) => {
          if (activeWorkspaceId) {
            await addTransaction({
              workspaceId: activeWorkspaceId,
              amountCents,
              category,
              note,
            });
          }
        }}
        onAddDebt={async (title, principalCents, aprBps, termMonths) => {
          if (activeWorkspaceId) {
            await addDebt({
              workspaceId: activeWorkspaceId,
              title,
              principalCents,
              annualInterestBps: aprBps,
              termMonths,
            });
          }
        }}
      />
    </SafeAreaView>
  );
}
