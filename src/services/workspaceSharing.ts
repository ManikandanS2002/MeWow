import QuickCrypto from "react-native-quick-crypto";
import {
  decryptText,
  deriveKeyFromPassphrase,
  encryptText,
  getOrCreateWorkspaceKey,
} from "@/services/crypto";
import { saveSecret } from "@/services/keychain";
import { getSupabaseClient } from "@/sync/supabaseClient";

export type WorkspaceRole = "admin" | "editor" | "viewer";

export interface WorkspaceInvitePayload {
  inviteId: string;
  workspaceId: string;
  role: WorkspaceRole;
  magicLink: string;
  expiresAt: string;
  wrappedWorkspaceKey: string;
  tokenHash: string;
}

export function generateInviteToken(): { rawToken: string; tokenHash: string } {
  const rawBytes = QuickCrypto.randomBytes(24);
  const rawToken = QuickCrypto.Buffer.from(rawBytes).toString("hex");
  const tokenHash = hashInviteToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashInviteToken(rawToken: string): string {
  return QuickCrypto.createHash("sha256").update(rawToken).digest("hex");
}

export function wrapWorkspaceKeyForInvite(
  workspaceKeyHex: string,
  rawInviteToken: string,
  workspaceId: string
): string {
  const saltHex = QuickCrypto.Buffer.from(workspaceId, "utf8").toString("hex");
  const wrappingKey = deriveKeyFromPassphrase(rawInviteToken, saltHex);
  return encryptText(workspaceKeyHex, wrappingKey);
}

export function unwrapWorkspaceKeyFromInvite(
  wrappedKey: string,
  rawInviteToken: string,
  workspaceId: string
): string {
  const saltHex = QuickCrypto.Buffer.from(workspaceId, "utf8").toString("hex");
  const wrappingKey = deriveKeyFromPassphrase(rawInviteToken, saltHex);
  return decryptText(wrappedKey, wrappingKey);
}

export function buildWorkspaceInviteLink(
  workspaceId: string,
  rawToken: string
): string {
  return `lifeos://invite?workspaceId=${encodeURIComponent(workspaceId)}&token=${encodeURIComponent(rawToken)}`;
}

export async function createWorkspaceInvite(
  workspaceId: string,
  role: WorkspaceRole = "editor",
  ttlHours = 24
): Promise<WorkspaceInvitePayload> {
  const { rawToken, tokenHash } = generateInviteToken();
  const workspaceKeyHex = await getOrCreateWorkspaceKey(workspaceId);
  const wrappedWorkspaceKey = wrapWorkspaceKeyForInvite(
    workspaceKeyHex,
    rawToken,
    workspaceId
  );

  const expiresAt = new Date(
    Date.now() + ttlHours * 60 * 60 * 1000
  ).toISOString();
  const inviteId = `inv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const supabase = getSupabaseClient();
  if (supabase) {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      throw new Error("Must be signed in to create a shared workspace invite.");
    }

    const { error: insertError } = await supabase
      .from("workspace_invites")
      .insert({
        id: inviteId,
        workspace_id: workspaceId,
        invited_by: user.id,
        token_hash: tokenHash,
        role,
        wrapped_workspace_key: wrappedWorkspaceKey,
        expires_at: expiresAt,
      });

    if (insertError) {
      throw new Error(`Failed to create invite: ${insertError.message}`);
    }
  }

  return {
    inviteId,
    workspaceId,
    role,
    magicLink: buildWorkspaceInviteLink(workspaceId, rawToken),
    expiresAt,
    wrappedWorkspaceKey,
    tokenHash,
  };
}

export async function acceptWorkspaceInvite(
  workspaceId: string,
  rawToken: string,
  wrappedWorkspaceKey: string,
  expiresAt: string
): Promise<boolean> {
  if (new Date(expiresAt).getTime() <= Date.now()) {
    throw new Error("This invite link has expired.");
  }

  const workspaceKeyHex = unwrapWorkspaceKeyFromInvite(
    wrappedWorkspaceKey,
    rawToken,
    workspaceId
  );

  return saveSecret(`workspace_e2ee_key_${workspaceId}`, workspaceKeyHex);
}
