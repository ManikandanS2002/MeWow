import React, { useState } from "react";
import { Pressable, Share, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import {
  createWorkspaceInvite,
  type WorkspaceInvitePayload,
  type WorkspaceRole,
} from "@/services/workspaceSharing";

export interface InviteMemberSheetProps {
  visible: boolean;
  workspaceId: string | null;
  workspaceName: string;
  onClose: () => void;
}

const ROLES: WorkspaceRole[] = ["editor", "viewer", "admin"];

export function InviteMemberSheet({
  visible,
  workspaceId,
  workspaceName,
  onClose,
}: InviteMemberSheetProps) {
  const [role, setRole] = useState<WorkspaceRole>("editor");
  const [invite, setInvite] = useState<WorkspaceInvitePayload | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!workspaceId) return;
    setLoading(true);
    try {
      const payload = await createWorkspaceInvite(workspaceId, role, 24);
      setInvite(payload);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    if (!invite) return;
    await Share.share({
      message: `Join my encrypted LifeOS workspace "${workspaceName}" (${invite.role}): ${invite.magicLink}`,
    });
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={() => {
        setInvite(null);
        onClose();
      }}
      title={`Invite to ${workspaceName}`}
    >
      <Text className="mb-3 text-xs text-white/60">
        Generates a 24-hour magic link carrying a token-wrapped E2EE workspace
        key. Server only stores the SHA-256 token hash.
      </Text>

      <Text className="mb-2 text-xs font-medium uppercase tracking-wider text-white/70">
        Member Role
      </Text>
      <View className="mb-4 flex-row gap-2">
        {ROLES.map((r) => {
          const active = role === r;
          return (
            <Pressable
              key={r}
              onPress={() => {
                void Haptics.selectionAsync();
                setRole(r);
                setInvite(null);
              }}
              className={`flex-1 items-center rounded-xl border py-2 ${
                active
                  ? "border-accent bg-accent/20"
                  : "border-white/10 bg-white/5"
              }`}
            >
              <Text className="text-xs font-semibold capitalize text-white">
                {r}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {invite ? (
        <View className="mb-4 rounded-2xl border border-accent/40 bg-white/5 p-3">
          <Text className="text-[11px] uppercase tracking-wider text-accent">
            Magic Link Ready (Expires in 24h)
          </Text>
          <Text className="mt-1 text-xs text-white/80" numberOfLines={2}>
            {invite.magicLink}
          </Text>
          <PrimaryButton
            label="Share Invite Link"
            className="mt-3"
            onPress={() => void handleShare()}
          />
        </View>
      ) : (
        <PrimaryButton
          label="Generate Magic Invite"
          loading={loading}
          onPress={() => void handleGenerate()}
        />
      )}
    </BottomSheet>
  );
}
