import React, { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { SecureInput } from "@/components/ui/SecureInput";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";

const WORKSPACE_COLORS = [
  "#6366F1",
  "#10B981",
  "#F59E0B",
  "#F43F5E",
  "#06B6D4",
  "#8B5CF6",
];

export interface WorkspaceSwitcherSheetProps {
  visible: boolean;
  onClose: () => void;
}

export function WorkspaceSwitcherSheet({
  visible,
  onClose,
}: WorkspaceSwitcherSheetProps) {
  const {
    workspaces,
    activeWorkspaceId,
    selectWorkspace,
    createWorkspace,
  } = useWorkspaceStore();

  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState("");
  const [selectedColor, setSelectedColor] = useState(WORKSPACE_COLORS[0]!);
  const [isShared, setIsShared] = useState(false);

  const handleSelect = (id: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    selectWorkspace(id);
    onClose();
  };

  const handleCreate = async () => {
    const created = await createWorkspace({
      name,
      hexColor: selectedColor,
      isShared,
    });
    if (created) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setName("");
      setIsShared(false);
      setIsCreating(false);
      onClose();
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={isCreating ? "New Workspace" : "Switch Workspace"}
    >
      {isCreating ? (
        <View>
          <SecureInput
            label="Workspace Name"
            placeholder="e.g. Side Project, Family Budget"
            secureTextEntry={false}
            value={name}
            onChangeText={setName}
            containerClassName="mb-4"
          />

          <Text className="mb-2 text-xs font-medium uppercase tracking-wider text-white/70">
            Accent Color
          </Text>
          <View className="mb-4 flex-row justify-between gap-2">
            {WORKSPACE_COLORS.map((hex) => {
              const active = selectedColor === hex;
              return (
                <Pressable
                  key={hex}
                  accessibilityRole="button"
                  accessibilityLabel={`Select workspace color ${hex}`}
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setSelectedColor(hex);
                  }}
                  className={`h-10 flex-1 items-center justify-center rounded-xl border ${
                    active ? "border-white bg-white/15" : "border-white/10 bg-white/5"
                  }`}
                >
                  <View
                    style={{ backgroundColor: hex }}
                    className="h-5 w-5 rounded-full"
                  />
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              setIsShared((prev) => !prev);
            }}
            className="mb-5 flex-row items-center justify-between rounded-2xl border border-white/15 bg-white/5 px-4 py-3"
          >
            <View>
              <Text className="text-sm font-medium text-white">
                Shared Workspace
              </Text>
              <Text className="text-xs text-white/55">
                {isShared
                  ? "Collaborative with partner or roommates"
                  : "Private personal workspace"}
              </Text>
            </View>
            <Ionicons
              name={isShared ? "people" : "lock-closed"}
              size={20}
              color={selectedColor}
            />
          </Pressable>

          <View className="flex-row gap-3">
            <PrimaryButton
              label="Cancel"
              variant="ghost"
              onPress={() => setIsCreating(false)}
              className="flex-1"
            />
            <PrimaryButton
              label="Create"
              onPress={() => void handleCreate()}
              className="flex-1"
            />
          </View>
        </View>
      ) : (
        <View>
          <ScrollView className="max-h-72" showsVerticalScrollIndicator={false}>
            {workspaces.map((ws) => {
              const active = ws.id === activeWorkspaceId;
              return (
                <Pressable
                  key={ws.id}
                  onPress={() => handleSelect(ws.id)}
                  className={`mb-2.5 flex-row items-center justify-between rounded-2xl border px-4 py-3.5 ${
                    active
                      ? "border-accent bg-white/10"
                      : "border-white/10 bg-white/5"
                  }`}
                >
                  <View className="flex-row items-center gap-3">
                    <View
                      style={{ backgroundColor: ws.hexColor }}
                      className="h-9 w-9 items-center justify-center rounded-xl"
                    >
                      <Ionicons
                        name={ws.isShared ? "people-outline" : "shield-checkmark-outline"}
                        size={18}
                        color="#FFFFFF"
                      />
                    </View>
                    <View>
                      <Text className="text-base font-semibold text-white">
                        {ws.name}
                      </Text>
                      <Text className="text-xs text-white/55">
                        {ws.isShared ? "Shared" : "Personal"} · {ws.hexColor}
                      </Text>
                    </View>
                  </View>

                  {active ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={22}
                      color={ws.hexColor}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>

          <PrimaryButton
            label="Create New Workspace"
            variant="ghost"
            className="mt-3"
            onPress={() => setIsCreating(true)}
          />
        </View>
      )}
    </BottomSheet>
  );
}
