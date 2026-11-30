import { Buffer } from "@craftzdog/react-native-buffer";
import {
  appendKeypadChar,
  parseAmountToCents,
} from "@/components/finance/NumericKeypad";
import {
  calculatePMT,
  formatCents,
  splitPaymentInterestAndPrincipal,
} from "@/services/financeMath";
import { useFinanceStore } from "@/stores/useFinanceStore";

jest.mock("react-native", () => ({}));
jest.mock("@expo/vector-icons", () => ({ Ionicons: "Ionicons" }));
jest.mock("expo-haptics", () => ({
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: "Light" },
}));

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
}));

jest.mock("@/db/client", () => {
  const txMock = {
    select: () => ({
      from: () => ({
        where: jest.fn().mockResolvedValue([]),
      }),
    }),
    insert: () => ({
      values: jest.fn().mockResolvedValue(undefined),
    }),
    update: () => ({
      set: () => ({
        where: jest.fn().mockResolvedValue(undefined),
      }),
    }),
  };

  return {
    db: {
      ...txMock,
      transaction: jest.fn(async (cb: (tx: typeof txMock) => Promise<unknown>) =>
        cb(txMock)
      ),
    },
  };
});

jest.mock("drizzle-orm", () => ({
  eq: jest.fn((a, b) => ({ a, b })),
}));

describe("Phase 4: Decimal.js PMT & Debt Amortization", () => {
  it("computes accurate monthly EMI for standard interest and 0% APR", () => {
    // $10,000 (1,000,000 cents) at 12.00% APR (1200 bps) for 12 months => ~$888.49 (88849 cents)
    const emi = calculatePMT(1_000_000, 1200, 12);
    expect(emi).toBe(88849);

    // 0% APR: $1,200 over 12 months => $100.00 (10000 cents)
    expect(calculatePMT(120_000, 0, 12)).toBe(10_000);
    expect(formatCents(88849)).toBe("$888.49");
  });

  it("splits repayment into interest and principal accurately", () => {
    const split = splitPaymentInterestAndPrincipal(1_000_000, 1200, 88849);
    expect(split.interestPaidCents).toBe(10_000);
    expect(split.principalPaidCents).toBe(78_849);
    expect(split.nextRemainingCents).toBe(921_151);
  });
});

describe("Phase 4: Custom Numeric Keypad", () => {
  it("handles decimal precision, leading zeros, and backspace", () => {
    let val = "0";
    val = appendKeypadChar(val, "4");
    val = appendKeypadChar(val, "2");
    val = appendKeypadChar(val, ".");
    val = appendKeypadChar(val, "5");
    val = appendKeypadChar(val, "9");
    val = appendKeypadChar(val, "7"); // ignored (max 2 decimals)
    expect(val).toBe("42.59");
    expect(parseAmountToCents(val)).toBe(4259);

    val = appendKeypadChar(val, "backspace");
    expect(val).toBe("42.5");
  });
});

describe("Phase 4: Finance & Debt Ledger Store", () => {
  beforeEach(() => {
    keychainSecrets.clear();
    useFinanceStore.setState({
      transactions: [],
      debts: [],
      ledger: [],
      isLoading: false,
    });
  });

  it("encrypts transaction notes and records debt repayments in ledger", async () => {
    const tx = await useFinanceStore.getState().addTransaction({
      workspaceId: "ws-personal",
      amountCents: 2450,
      category: "Food",
      note: "Dinner with partner",
    });

    expect(tx).not.toBeNull();
    expect(tx?.note).toBe("Dinner with partner");
    expect(tx?.encryptedNote?.startsWith("v1:")).toBe(true);
    expect(tx?.encryptedNote).not.toContain("Dinner");

    const debt = await useFinanceStore.getState().addDebt({
      workspaceId: "ws-personal",
      title: "Auto Loan",
      principalCents: 1_000_000,
      annualInterestBps: 1200,
      termMonths: 12,
    });

    expect(debt?.emiCents).toBe(88849);

    const ledgerEntry = await useFinanceStore
      .getState()
      .recordDebtRepayment(debt!.id, 88849);

    expect(ledgerEntry).not.toBeNull();
    expect(ledgerEntry?.principalPaidCents).toBe(78_849);
    expect(useFinanceStore.getState().debts[0]?.remainingCents).toBe(921_151);
    expect(useFinanceStore.getState().ledger).toHaveLength(1);
  });
});
