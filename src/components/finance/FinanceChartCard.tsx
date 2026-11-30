import React, { useMemo } from "react";
import { Text, View } from "react-native";
import { Bar, CartesianChart } from "victory-native";
import { GlassCard } from "@/components/ui/GlassCard";
import type { TransactionItem } from "@/stores/useFinanceStore";
import { useThemeStore } from "@/stores/useThemeStore";

export interface FinanceChartCardProps {
  transactions: TransactionItem[];
}

interface CategoryDatum {
  [key: string]: unknown;
  category: string;
  totalDollars: number;
}

export function FinanceChartCard({ transactions }: FinanceChartCardProps) {
  const accentColor = useThemeStore((s) => s.accentColor);

  const chartData = useMemo<CategoryDatum[]>(() => {
    const totals = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type !== "expense") continue;
      totals.set(
        tx.category,
        (totals.get(tx.category) ?? 0) + tx.amountCents / 100
      );
    }

    if (totals.size === 0) {
      return [
        { category: "Food", totalDollars: 0 },
        { category: "Housing", totalDollars: 0 },
        { category: "Utils", totalDollars: 0 },
      ];
    }

    return Array.from(totals.entries())
      .slice(0, 5)
      .map(([category, totalDollars]) => ({
        category: category.slice(0, 7),
        totalDollars: Math.round(totalDollars * 100) / 100,
      }));
  }, [transactions]);

  return (
    <GlassCard highlighted>
      <Text className="text-xs font-semibold uppercase tracking-widest text-accent">
        Spending Breakdown
      </Text>
      <Text className="mt-1 text-base font-semibold text-white">
        Expenses by Category
      </Text>

      <View className="mt-3 h-44 w-full">
        <CartesianChart
          data={chartData}
          xKey="category"
          yKeys={["totalDollars"]}
          domainPadding={{ left: 24, right: 24, top: 12 }}
          axisOptions={{
            labelColor: "rgba(255,255,255,0.6)",
            lineColor: "rgba(255,255,255,0.12)",
          }}
        >
          {({ points, chartBounds }) => (
            <Bar
              points={points.totalDollars}
              chartBounds={chartBounds}
              color={accentColor}
              roundedCorners={{ topLeft: 8, topRight: 8 }}
            />
          )}
        </CartesianChart>
      </View>
    </GlassCard>
  );
}
