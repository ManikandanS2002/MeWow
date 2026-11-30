import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecureInput } from "@/components/ui/SecureInput";
import type { ReminderFrequency } from "@/services/notifications";

export type ActiveEntrySheet = "task" | "note" | "reminder" | null;

export interface QuickEntrySheetsProps {
  activeSheet: ActiveEntrySheet;
  onClose: () => void;
  onCreateTask: (title: string) => Promise<void>;
  onCreateNote: (title: string, content: string) => Promise<void>;
  onCreateReminder: (
    title: string,
    frequency: ReminderFrequency
  ) => Promise<void>;
}

const FREQUENCIES: ReminderFrequency[] = ["once", "daily", "weekly", "monthly"];

export function QuickEntrySheets({
  activeSheet,
  onClose,
  onCreateTask,
  onCreateNote,
  onCreateReminder,
}: QuickEntrySheetsProps) {
  const [title, setTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [frequency, setFrequency] = useState<ReminderFrequency>("daily");

  const resetAndClose = () => {
    setTitle("");
    setNoteContent("");
    setFrequency("daily");
    onClose();
  };

  const handleSubmit = async () => {
    if (!title.trim()) return;

    if (activeSheet === "task") {
      await onCreateTask(title);
    } else if (activeSheet === "note") {
      await onCreateNote(title, noteContent);
    } else if (activeSheet === "reminder") {
      await onCreateReminder(title, frequency);
    }

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    resetAndClose();
  };

  const sheetTitle =
    activeSheet === "task"
      ? "New Task"
      : activeSheet === "note"
        ? "New Encrypted Note"
        : "New Reminder";

  return (
    <BottomSheet
      visible={activeSheet !== null}
      onClose={resetAndClose}
      title={sheetTitle}
    >
      <SecureInput
        label="Title"
        placeholder={
          activeSheet === "task"
            ? "e.g. Pay electricity bill"
            : activeSheet === "note"
              ? "e.g. Recovery seed backup location"
              : "e.g. Review monthly budget"
        }
        secureTextEntry={false}
        value={title}
        onChangeText={setTitle}
        containerClassName="mb-4"
      />

      {activeSheet === "note" ? (
        <SecureInput
          label="Encrypted Content (AES-256-GCM)"
          placeholder="Stored as ciphertext in SQLite & cloud..."
          secureTextEntry={false}
          multiline
          numberOfLines={4}
          value={noteContent}
          onChangeText={setNoteContent}
          containerClassName="mb-4"
        />
      ) : null}

      {activeSheet === "reminder" ? (
        <View className="mb-4">
          <Text className="mb-2 text-xs font-medium uppercase tracking-wider text-white/70">
            Recurrence (RRule)
          </Text>
          <View className="flex-row gap-2">
            {FREQUENCIES.map((freq) => {
              const active = frequency === freq;
              return (
                <Pressable
                  key={freq}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setFrequency(freq);
                  }}
                  className={`flex-1 items-center rounded-xl border py-2.5 ${
                    active
                      ? "border-accent bg-accent/20"
                      : "border-white/10 bg-white/5"
                  }`}
                >
                  <Text className="text-xs font-semibold capitalize text-white">
                    {freq}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      <PrimaryButton
        label={activeSheet === "note" ? "Encrypt & Save" : "Save"}
        onPress={() => void handleSubmit()}
      />
    </BottomSheet>
  );
}
