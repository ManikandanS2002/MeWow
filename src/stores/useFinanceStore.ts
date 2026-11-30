import { eq } from "drizzle-orm";
import { create } from "zustand";
import { db } from "@/db/client";
import { debtLedger, debts, transactions } from "@/db/schema";
import {
  decryptText,
  encryptText,
  getOrCreateWorkspaceKey,
} from "@/services/crypto";
import {
  calculatePMT,
  splitPaymentInterestAndPrincipal,
} from "@/services/financeMath";

export type TransactionType = "expense" | "income";

export interface TransactionItem {
  id: string;
  workspaceId: string;
  userId: string;
  amountCents: number;
  category: string;
  type: TransactionType;
  note: string | null;
  encryptedNote: string | null;
  occurredAt: string;
  createdAt: string;
}

export interface DebtItem {
  id: string;
  workspaceId: string;
  userId: string;
  title: string;
  principalCents: number;
  remainingCents: number;
  annualInterestBps: number;
  termMonths: number;
  emiCents: number;
  createdAt: string;
}

export interface DebtLedgerItem {
  id: string;
  debtId: string;
  workspaceId: string;
  userId: string;
  paymentCents: number;
  principalPaidCents: number;
  interestPaidCents: number;
  paidAt: string;
}

export interface AddTransactionInput {
  workspaceId: string;
  amountCents: number;
  category: string;
  type?: TransactionType;
  note?: string;
  occurredAt?: string;
  userId?: string;
}

export interface AddDebtInput {
  workspaceId: string;
  title: string;
  principalCents: number;
  annualInterestBps: number;
  termMonths: number;
  userId?: string;
}

export interface FinanceState {
  transactions: TransactionItem[];
  debts: DebtItem[];
  ledger: DebtLedgerItem[];
  isLoading: boolean;

  loadFinanceData: (workspaceId: string) => Promise<void>;
  addTransaction: (input: AddTransactionInput) => Promise<TransactionItem | null>;
  addDebt: (input: AddDebtInput) => Promise<DebtItem | null>;
  recordDebtRepayment: (
    debtId: string,
    paymentCents: number,
    userId?: string
  ) => Promise<DebtLedgerItem | null>;
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const useFinanceStore = create<FinanceState>((set, get) => ({
  transactions: [],
  debts: [],
  ledger: [],
  isLoading: false,

  loadFinanceData: async (workspaceId: string) => {
    set({ isLoading: true });
    try {
      const [txRows, debtRows, ledgerRows, keyHex] = await Promise.all([
        db
          .select()
          .from(transactions)
          .where(eq(transactions.workspaceId, workspaceId)),
        db.select().from(debts).where(eq(debts.workspaceId, workspaceId)),
        db
          .select()
          .from(debtLedger)
          .where(eq(debtLedger.workspaceId, workspaceId)),
        getOrCreateWorkspaceKey(workspaceId),
      ]);

      const decryptedTxs: TransactionItem[] = txRows.map((row) => {
        let note: string | null = null;
        if (row.encryptedNote) {
          try {
            note = decryptText(row.encryptedNote, keyHex);
          } catch {
            note = "[Encrypted]";
          }
        }
        return {
          ...row,
          type: row.type === "income" ? "income" : "expense",
          note,
        };
      });

      set({
        transactions: decryptedTxs,
        debts: debtRows,
        ledger: ledgerRows,
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  addTransaction: async (input: AddTransactionInput) => {
    if (input.amountCents <= 0) return null;

    const now = new Date().toISOString();
    const trimmedNote = input.note?.trim() ?? "";
    let encryptedNote: string | null = null;

    if (trimmedNote) {
      const keyHex = await getOrCreateWorkspaceKey(input.workspaceId);
      encryptedNote = encryptText(trimmedNote, keyHex);
    }

    const dbRow = {
      id: createId("tx"),
      workspaceId: input.workspaceId,
      userId: input.userId ?? "local-owner",
      amountCents: input.amountCents,
      category: input.category.trim() || "General",
      type: input.type ?? "expense",
      encryptedNote,
      occurredAt: input.occurredAt ?? now,
      createdAt: now,
    };

    await db.insert(transactions).values(dbRow);

    const item: TransactionItem = {
      ...dbRow,
      type: input.type ?? "expense",
      note: trimmedNote || null,
    };

    set((s) => ({ transactions: [item, ...s.transactions] }));
    return item;
  },

  addDebt: async (input: AddDebtInput) => {
    const trimmedTitle = input.title.trim();
    if (!trimmedTitle || input.principalCents <= 0 || input.termMonths <= 0) {
      return null;
    }

    const emiCents = calculatePMT(
      input.principalCents,
      input.annualInterestBps,
      input.termMonths
    );

    const row: DebtItem = {
      id: createId("debt"),
      workspaceId: input.workspaceId,
      userId: input.userId ?? "local-owner",
      title: trimmedTitle,
      principalCents: input.principalCents,
      remainingCents: input.principalCents,
      annualInterestBps: input.annualInterestBps,
      termMonths: input.termMonths,
      emiCents,
      createdAt: new Date().toISOString(),
    };

    await db.insert(debts).values(row);
    set((s) => ({ debts: [row, ...s.debts] }));
    return row;
  },

  recordDebtRepayment: async (
    debtId: string,
    paymentCents: number,
    userId = "local-owner"
  ) => {
    const target = get().debts.find((d) => d.id === debtId);
    if (!target || paymentCents <= 0 || target.remainingCents <= 0) {
      return null;
    }

    const split = splitPaymentInterestAndPrincipal(
      target.remainingCents,
      target.annualInterestBps,
      paymentCents
    );

    const entry: DebtLedgerItem = {
      id: createId("ledger"),
      debtId,
      workspaceId: target.workspaceId,
      userId,
      paymentCents,
      principalPaidCents: split.principalPaidCents,
      interestPaidCents: split.interestPaidCents,
      paidAt: new Date().toISOString(),
    };

    await db.transaction(async (tx) => {
      await tx
        .update(debts)
        .set({ remainingCents: split.nextRemainingCents })
        .where(eq(debts.id, debtId));

      await tx.insert(debtLedger).values(entry);
    });

    set((s) => ({
      debts: s.debts.map((d) =>
        d.id === debtId
          ? { ...d, remainingCents: split.nextRemainingCents }
          : d
      ),
      ledger: [entry, ...s.ledger],
    }));

    return entry;
  },
}));
