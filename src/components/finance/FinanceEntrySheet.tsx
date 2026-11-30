import React, { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import {
  NumericKeypad,
  parseAmountToCents,
} from "@/components/finance/NumericKeypad";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecureInput } from "@/components/ui/SecureInput";
import { calculatePMT, formatCents } from "@/services/financeMath";

const CATEGORIES = ["Food", "Housing", "Transport", "Utilities", "Other"];

export type FinanceSheetMode = "expense" | "debt" | null;

export interface FinanceEntrySheetProps {
  mode: FinanceSheetMode;
  onClose: () => void;
  onAddExpense: (
    amountCents: number,
    category: string,
    note?: string
  ) => Promise<void>;
  onAddDebt: (
    title: string,
    principalCents: number,
    annualInterestBps: number,
    termMonths: number
  ) => Promise<void>;
}

export function FinanceEntrySheet({
  mode,
  onClose,
  onAddExpense,
  onAddDebt,
}: FinanceEntrySheetProps) {
  const [amountText, setAmountText] = useState("0");
  const [category, setCategory] = useState(CATEGORIES[0]!);
  const [note, setNote] = useState("");

  const [debtTitle, setDebtTitle] = useState("");
  const [aprText, setAprText] = useState("8.5");
  const [monthsText, setMonthsText] = useState("12");

  const previewEmiCents = useMemo(() => {
    const principal = parseAmountToCents(amountText);
    const apr = Number.parseFloat(aprText);
    const months = Number.parseInt(monthsText, 10);
    if (principal <= 0 || !Number.isFinite(apr) || !Number.isFinite(months)) {
      return 0;
    }
    return calculatePMT(principal, Math.round(apr * 100), months);
  }, [amountText, aprText, monthsText]);

  const resetAndClose = () => {
    setAmountText("0");
    setCategory(CATEGORIES[0]!);
    setNote("");
    setDebtTitle("");
    setAprText("8.5");
    setMonthsText("12");
    onClose();
  };

  const handleSubmit = async () => {
    const cents = parseAmountToCents(amountText);
    if (cents <= 0) return;

    if (mode === "expense") {
      await onAddExpense(cents, category, note);
    } else if (mode === "debt") {
      const apr = Number.parseFloat(aprText) || 0;
      const months = Number.parseInt(monthsText, 10) || 12;
      await onAddDebt(debtTitle, cents, Math.round(apr * 100), months);
    }

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    resetAndClose();
  };

  return (
    <BottomSheet
      visible={mode !== null}
      onClose={resetAndClose}
      title={mode === "debt" ? "Add Debt / Loan" : "Quick Expense"}
    >
      <NumericKeypad value={amountText} onChange={setAmountText} />

      {mode === "expense" ? (
        <View className="mt-4">
          <Text className="mb-2 text-xs font-medium uppercase tracking-wider text-white/70">
            Category
          </Text>
          <View className="mb-3 flex-row flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setCategory(cat);
                  }}
                  className={`rounded-xl border px-3 py-1.5 ${
                    active
                      ? "border-accent bg-accent/20"
                      : "border-white/10 bg-white/5"
                  }`}
                >
                  <Text className="text-xs font-medium text-white">{cat}</Text>
                </Pressable>
              );
            })}
          </View>

          <SecureInput
            label="Encrypted Note (Optional)"
            placeholder="E2EE memo..."
            secureTextEntry={false}
            value={note}
            onChangeText={setNote}
            containerClassName="mb-4"
          />
        </View>
      ) : (
        <View className="mt-4 gap-3">
          <SecureInput
            label="Loan / Debt Name"
            placeholder="e.g. Auto Loan, Home Mortgage"
            secureTextEntry={false}
            value={debtTitle}
            onChangeText={setDebtTitle}
          />
          <View className="flex-row gap-3">
            <SecureInput
              label="APR (%)"
              secureTextEntry={false}
              keyboardType="decimal-pad"
              value={aprText}
              onChangeText={setAprText}
              containerClassName="flex-1"
            />
            <SecureInput
              label="Term (Months)"
              secureTextEntry={false}
              keyboardType="number-pad"
              value={monthsText}
              onChangeText={setMonthsText}
              containerClassName="flex-1"
            />
          </View>
          <Text className="mb-2 text-xs text-accent">
            Calculated Monthly EMI: {formatCents(previewEmiCents)}
          </Text>
        </View>
      )}

      <PrimaryButton
        label={mode === "debt" ? "Save Debt" : "Save Expense"}
        onPress={() => void handleSubmit()}
      />
    </BottomSheet>
  );
}
