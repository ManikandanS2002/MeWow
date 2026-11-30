import { Buffer } from "@craftzdog/react-native-buffer";
import { generateMasterKeyHex } from "@/services/crypto";
import { resolveTierFromCustomerInfo } from "@/services/monetization";
import {
  acceptWorkspaceInvite,
  buildWorkspaceInviteLink,
  generateInviteToken,
  unwrapWorkspaceKeyFromInvite,
  wrapWorkspaceKeyForInvite,
} from "@/services/workspaceSharing";
import { useAuthStore } from "@/stores/useAuthStore";
import {
  FREE_MONTHLY_CREDITS,
  useCreditsStore,
} from "@/stores/useCreditsStore";

jest.mock("react-native", () => ({
  Platform: { OS: "ios" },
}));

jest.mock("expo-local-authentication", () => ({
  AuthenticationType: { FINGERPRINT: 1, FACIAL_RECOGNITION: 2 },
  hasHardwareAsync: jest.fn().mockResolvedValue(true),
  isEnrolledAsync: jest.fn().mockResolvedValue(true),
  supportedAuthenticationTypesAsync: jest.fn().mockResolvedValue([2]),
  authenticateAsync: jest.fn().mockResolvedValue({ success: true }),
}));

jest.mock("react-native-purchases", () => ({
  __esModule: true,
  default: {
    configure: jest.fn(),
    getCustomerInfo: jest.fn(),
    restorePurchases: jest.fn(),
  },
}));

jest.mock("react-native-quick-crypto", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const nodeCrypto = require("crypto");
  return {
    __esModule: true,
    default: {
      Buffer,
      randomBytes: (size: number) => nodeCrypto.randomBytes(size),
      createHash: (algo: string) => nodeCrypto.createHash(algo),
      createCipheriv: (algo: string, key: Uint8Array, iv: Uint8Array) =>
        nodeCrypto.createCipheriv(algo, key, iv),
      createDecipheriv: (algo: string, key: Uint8Array, iv: Uint8Array) =>
        nodeCrypto.createDecipheriv(algo, key, iv),
      pbkdf2Sync: (
        pass: string,
        salt: Uint8Array,
        iter: number,
        len: number,
        digest: string
      ) => nodeCrypto.pbkdf2Sync(pass, salt, iter, len, digest),
    },
  };
});

const keychainSecrets = new Map<string, string>();
jest.mock("@/services/keychain", () => ({
  readSecret: jest.fn(async (k: string) => keychainSecrets.get(k) ?? null),
  saveSecret: jest.fn(async (k: string, v: string) => {
    keychainSecrets.set(k, v);
    return true;
  }),
  deleteSecret: jest.fn(async (k: string) => keychainSecrets.delete(k)),
}));

describe("Phase 5: Shared Workspace E2EE & Magic Link Invites", () => {
  beforeEach(() => {
    keychainSecrets.clear();
  });

  it("wraps and unwraps a workspace E2EE key via an invite token", async () => {
    const workspaceId = "ws-shared-duo";
    const workspaceKey = generateMasterKeyHex();
    const { rawToken, tokenHash } = generateInviteToken();

    expect(tokenHash).not.toBe(rawToken);
    expect(buildWorkspaceInviteLink(workspaceId, rawToken)).toContain(
      "lifeos://invite?"
    );

    const wrapped = wrapWorkspaceKeyForInvite(
      workspaceKey,
      rawToken,
      workspaceId
    );
    expect(wrapped).not.toContain(workspaceKey);

    const unwrapped = unwrapWorkspaceKeyFromInvite(
      wrapped,
      rawToken,
      workspaceId
    );
    expect(unwrapped).toBe(workspaceKey);

    const futureExpiry = new Date(Date.now() + 60_000).toISOString();
    const accepted = await acceptWorkspaceInvite(
      workspaceId,
      rawToken,
      wrapped,
      futureExpiry
    );
    expect(accepted).toBe(true);
    expect(keychainSecrets.get(`workspace_e2ee_key_${workspaceId}`)).toBe(
      workspaceKey
    );
  });

  it("rejects expired workspace invites", async () => {
    const expired = new Date(Date.now() - 60_000).toISOString();
    await expect(
      acceptWorkspaceInvite("ws-1", "tok", "v1:a:b:c", expired)
    ).rejects.toThrow("expired");
  });
});

describe("Phase 6: RevenueCat Entitlements & AI Credits", () => {
  beforeEach(() => {
    useAuthStore.getState().setEntitlements("free");
    useCreditsStore.getState().resetMonthlyCredits();
  });

  it("resolves free, pro, and duo tiers from RevenueCat CustomerInfo", () => {
    expect(
      resolveTierFromCustomerInfo({
        entitlements: { active: {} },
      } as never)
    ).toBe("free");

    expect(
      resolveTierFromCustomerInfo({
        entitlements: { active: { pro: {} } },
      } as never)
    ).toBe("pro");

    expect(
      resolveTierFromCustomerInfo({
        entitlements: { active: { pro: {}, duo: {} } },
      } as never)
    ).toBe("duo");
  });

  it("deducts free AI credits down to zero and prompts upgrade, while Pro is unlimited", async () => {
    expect(useCreditsStore.getState().creditsRemaining).toBe(
      FREE_MONTHLY_CREDITS
    );

    for (let i = 0; i < FREE_MONTHLY_CREDITS; i++) {
      const res = await useCreditsStore
        .getState()
        .requestAIAssist("categorize_expense", "Coffee $5");
      expect(res.ok).toBe(true);
    }

    expect(useCreditsStore.getState().creditsRemaining).toBe(0);

    const exhausted = await useCreditsStore
      .getState()
      .requestAIAssist("categorize_expense", "Lunch $12");
    expect(exhausted.ok).toBe(false);
    expect(exhausted.needsUpgrade).toBe(true);

    // Upgrade to Pro -> unlimited
    useAuthStore.getState().setEntitlements("pro");
    const proRes = await useCreditsStore
      .getState()
      .requestAIAssist("summarize_notes", "Notes");
    expect(proRes.ok).toBe(true);
  });
});
