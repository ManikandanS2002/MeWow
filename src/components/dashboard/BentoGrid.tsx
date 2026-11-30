import React from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";
import { GlassCard } from "@/components/ui/GlassCard";
import { formatCents } from "@/services/financeMath";
import type {
  DecryptedNoteItem,
  ReminderItem,
  TaskItem,
} from "@/stores/useCoreModulesStore";
import { useThemeStore } from "@/stores/useThemeStore";

export interface BentoGridProps {
  tasks: TaskItem[];
  notes: DecryptedNoteItem[];
  reminders: ReminderItem[];
  totalEmiCents: number;
  totalSpentCents: number;
  onOpenFinance: () => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onDeleteNote: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onOpenNewTask: () => void;
  onOpenNewNote: () => void;
  onOpenNewReminder: () => void;
}

export function BentoGrid({
  tasks,
  notes,
  reminders,
  totalEmiCents,
  totalSpentCents,
  onOpenFinance,
  onToggleTask,
  onDeleteTask,
  onDeleteNote,
  onDeleteReminder,
  onOpenNewTask,
  onOpenNewNote,
  onOpenNewReminder,
}: BentoGridProps) {
  const accentColor = useThemeStore((s) => s.accentColor);

  return (
    <View className="gap-4">
      {/* Top Bento Row: Today's EMIs & Quick Add Expense */}
      <View className="flex-row gap-3">
        <Pressable onPress={onOpenFinance} className="flex-1">
          <GlassCard highlighted>
            <View className="flex-row items-center justify-between">
              <Text className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                Today&apos;s EMIs
              </Text>
              <Ionicons name="calendar-outline" size={16} color={accentColor} />
            </View>
            <Text className="mt-2 text-2xl font-bold text-white">
              {formatCents(totalEmiCents)}
            </Text>
            <Text className="mt-1 text-xs text-white/55">
              Tap for Debt Ledger
            </Text>
          </GlassCard>
        </Pressable>

        <Pressable onPress={onOpenFinance} className="flex-1">
          <GlassCard>
            <View className="flex-row items-center justify-between">
              <Text className="text-[11px] font-semibold uppercase tracking-wider text-white/70">
                Quick Expense
              </Text>
              <Ionicons name="wallet-outline" size={16} color={accentColor} />
            </View>
            <Text className="mt-2 text-2xl font-bold text-white">
              {formatCents(totalSpentCents)}
            </Text>
            <Text className="mt-1 text-xs text-white/55">
              Tap to log & chart
            </Text>
          </GlassCard>
        </Pressable>
      </View>

      {/* Tasks Card */}
      <GlassCard>
        <View className="mb-3 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Ionicons name="checkbox-outline" size={18} color={accentColor} />
            <Text className="text-base font-semibold text-white">Tasks</Text>
          </View>
          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              onOpenNewTask();
            }}
            className="rounded-xl bg-accent/20 px-3 py-1"
          >
            <Text className="text-xs font-semibold text-accent">+ Add</Text>
          </Pressable>
        </View>

        {tasks.length === 0 ? (
          <Text className="text-xs text-white/50">
            No tasks in this workspace yet.
          </Text>
        ) : (
          <View className="gap-2">
            {tasks.map((task) => (
              <Animated.View
                key={task.id}
                entering={FadeInDown.duration(180)}
                exiting={FadeOut.duration(140)}
                className="flex-row items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5"
              >
                <Pressable
                  onPress={() => {
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    onToggleTask(task.id);
                  }}
                  className="flex-1 flex-row items-center gap-3"
                >
                  <Ionicons
                    name={task.completed ? "checkmark-circle" : "ellipse-outline"}
                    size={20}
                    color={task.completed ? accentColor : "rgba(255,255,255,0.5)"}
                  />
                  <Text
                    className={`flex-1 text-sm ${
                      task.completed
                        ? "text-white/40 line-through"
                        : "text-white"
                    }`}
                  >
                    {task.title}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Delete task: ${task.title}`}
                  onPress={() => onDeleteTask(task.id)}
                  hitSlop={8}
                  className="ml-2"
                >
                  <Ionicons
                    name="trash-outline"
                    size={16}
                    color="rgba(255,255,255,0.4)"
                  />
                </Pressable>
              </Animated.View>
            ))}
          </View>
        )}
      </GlassCard>

      {/* Recent Encrypted Notes Card */}
      <GlassCard>
        <View className="mb-3 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Ionicons name="lock-closed-outline" size={18} color={accentColor} />
            <Text className="text-base font-semibold text-white">
              Recent Notes
            </Text>
            <View className="rounded-full bg-white/10 px-2 py-0.5">
              <Text className="text-[10px] font-medium text-white/70">
                E2EE
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              onOpenNewNote();
            }}
            className="rounded-xl bg-accent/20 px-3 py-1"
          >
            <Text className="text-xs font-semibold text-accent">+ Note</Text>
          </Pressable>
        </View>

        {notes.length === 0 ? (
          <Text className="text-xs text-white/50">
            Zero-knowledge notes are encrypted with AES-256-GCM locally.
          </Text>
        ) : (
          <View className="gap-2.5">
            {notes.map((note) => (
              <View
                key={note.id}
                className="rounded-2xl border border-white/10 bg-white/5 p-3"
              >
                <View className="flex-row items-center justify-between">
                  <Text className="text-sm font-semibold text-white">
                    {note.title}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Delete note: ${note.title}`}
                    onPress={() => onDeleteNote(note.id)}
                    hitSlop={8}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={16}
                      color="rgba(255,255,255,0.4)"
                    />
                  </Pressable>
                </View>
                <Text className="mt-1 text-xs text-white/70" numberOfLines={3}>
                  {note.content}
                </Text>
              </View>
            ))}
          </View>
        )}
      </GlassCard>

      {/* Recurring Reminders Card */}
      <GlassCard>
        <View className="mb-3 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Ionicons name="alarm-outline" size={18} color={accentColor} />
            <Text className="text-base font-semibold text-white">
              Reminders
            </Text>
          </View>
          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              onOpenNewReminder();
            }}
            className="rounded-xl bg-accent/20 px-3 py-1"
          >
            <Text className="text-xs font-semibold text-accent">+ Remind</Text>
          </Pressable>
        </View>

        {reminders.length === 0 ? (
          <Text className="text-xs text-white/50">
            Schedule one-time or recurring RRule reminders.
          </Text>
        ) : (
          <View className="gap-2">
            {reminders.map((rem) => (
              <View
                key={rem.id}
                className="flex-row items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5"
              >
                <View className="flex-1">
                  <Text className="text-sm font-medium text-white">
                    {rem.title}
                  </Text>
                  <Text className="mt-0.5 text-[11px] text-white/55">
                    {rem.rruleString ? "Recurring · " : "Once · "}
                    {new Date(rem.nextTriggerAt).toLocaleString()}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Delete reminder: ${rem.title}`}
                  onPress={() => onDeleteReminder(rem.id)}
                  hitSlop={8}
                >
                  <Ionicons
                    name="trash-outline"
                    size={16}
                    color="rgba(255,255,255,0.4)"
                  />
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </GlassCard>
    </View>
  );
}
