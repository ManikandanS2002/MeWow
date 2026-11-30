import { Buffer } from "@craftzdog/react-native-buffer";
import { decryptText, encryptText, generateMasterKeyHex } from "@/services/crypto";
import { buildRRuleString, computeNextOccurrence } from "@/services/notifications";
import { useCoreModulesStore } from "@/stores/useCoreModulesStore";

jest.mock("react-native-quick-crypto", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const nodeCrypto = require("crypto");
  return {
    __esModule: true,
    default: {
      Buffer,
      randomBytes: (size: number) => nodeCrypto.randomBytes(size),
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

jest.mock("expo-notifications", () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  requestPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  scheduleNotificationAsync: jest.fn().mockResolvedValue("notif-id-1"),
  SchedulableTriggerInputTypes: { TIME_INTERVAL: "timeInterval" },
}));

const insertedRows: Record<string, unknown[]> = {
  tasks: [],
  notes: [],
  reminders: [],
};

jest.mock("@/db/client", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: jest.fn().mockResolvedValue([]),
      }),
    }),
    insert: (table: { _: { name: string } }) => ({
      values: jest.fn(async (row: unknown) => {
        const name = table?._?.name ?? "tasks";
        insertedRows[name] = insertedRows[name] ?? [];
        insertedRows[name]!.push(row);
      }),
    }),
    update: () => ({
      set: () => ({
        where: jest.fn().mockResolvedValue(undefined),
      }),
    }),
    delete: () => ({
      where: jest.fn().mockResolvedValue(undefined),
    }),
  },
}));

jest.mock("drizzle-orm", () => ({
  eq: jest.fn((a, b) => ({ a, b })),
}));

describe("Phase 3: E2EE Crypto (AES-256-GCM)", () => {
  it("encrypts and decrypts note content and rejects wrong keys", () => {
    const key = generateMasterKeyHex();
    const wrongKey = generateMasterKeyHex();
    const secret = "Bank PIN 4821 and recovery phrase";

    const encrypted = encryptText(secret, key);
    expect(encrypted.startsWith("v1:")).toBe(true);
    expect(encrypted).not.toContain("4821");

    const decrypted = decryptText(encrypted, key);
    expect(decrypted).toBe(secret);

    expect(() => decryptText(encrypted, wrongKey)).toThrow();
  });
});

describe("Phase 3: Recurring Reminders (RRule)", () => {
  it("builds a daily RRule string and computes the next occurrence", () => {
    const start = new Date("2026-11-30T09:00:00.000Z");
    const ruleStr = buildRRuleString("daily", start);
    expect(ruleStr).toContain("FREQ=DAILY");

    const next = computeNextOccurrence(ruleStr, start);
    expect(next).not.toBeNull();
    expect(next!.toISOString()).toBe("2026-12-01T09:00:00.000Z");
  });
});

describe("Phase 3: Local-First Core Modules Store", () => {
  beforeEach(() => {
    keychainSecrets.clear();
    insertedRows.tasks = [];
    insertedRows.notes = [];
    insertedRows.reminders = [];
    useCoreModulesStore.setState({
      tasks: [],
      notes: [],
      reminders: [],
      isLoading: false,
    });
  });

  it("creates and toggles tasks locally", async () => {
    const task = await useCoreModulesStore
      .getState()
      .addTask("ws-personal", "Review E2EE backups");

    expect(task).not.toBeNull();
    expect(useCoreModulesStore.getState().tasks).toHaveLength(1);
    expect(useCoreModulesStore.getState().tasks[0]?.completed).toBe(false);

    await useCoreModulesStore.getState().toggleTask(task!.id);
    expect(useCoreModulesStore.getState().tasks[0]?.completed).toBe(true);
  });

  it("encrypts note content before persisting while keeping plaintext in memory", async () => {
    const note = await useCoreModulesStore
      .getState()
      .addNote("ws-personal", "Vault Key", "Super secret seed");

    expect(note).not.toBeNull();
    expect(note?.content).toBe("Super secret seed");
    expect(note?.encryptedContent.startsWith("v1:")).toBe(true);
    expect(note?.encryptedContent).not.toContain("Super secret seed");
  });

  it("creates a recurring reminder and schedules a notification", async () => {
    const rem = await useCoreModulesStore
      .getState()
      .addReminder("ws-personal", "Pay rent", "monthly");

    expect(rem).not.toBeNull();
    expect(rem?.rruleString).toContain("FREQ=MONTHLY");
    expect(useCoreModulesStore.getState().reminders).toHaveLength(1);
  });
});
