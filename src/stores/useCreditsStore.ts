import { create } from "zustand";
import { useAuthStore } from "@/stores/useAuthStore";
import { getSupabaseClient } from "@/sync/supabaseClient";

export type AIAction = "categorize_expense" | "summarize_notes";

export interface CreditsState {
  creditsRemaining: number;
  isProcessing: boolean;
  lastError: string | null;

  consumeLocalCredit: () => boolean;
  requestAIAssist: (
    action: AIAction,
    input: string
  ) => Promise<{ ok: boolean; result?: string; needsUpgrade?: boolean }>;
  resetMonthlyCredits: () => void;
}

export const FREE_MONTHLY_CREDITS = 20;

export const useCreditsStore = create<CreditsState>((set, get) => ({
  creditsRemaining: FREE_MONTHLY_CREDITS,
  isProcessing: false,
  lastError: null,

  consumeLocalCredit: () => {
    const { entitlements } = useAuthStore.getState();
    if (entitlements.pro || entitlements.duo) {
      return true;
    }

    const current = get().creditsRemaining;
    if (current <= 0) {
      set({ lastError: "AI credit limit reached. Upgrade to Pro for unlimited." });
      return false;
    }

    set({ creditsRemaining: current - 1, lastError: null });
    return true;
  },

  requestAIAssist: async (action: AIAction, input: string) => {
    const { entitlements } = useAuthStore.getState();
    const isUnlimited = entitlements.pro || entitlements.duo;

    if (!isUnlimited && get().creditsRemaining <= 0) {
      return { ok: false, needsUpgrade: true };
    }

    set({ isProcessing: true, lastError: null });
    try {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase.functions.invoke("ai-assist", {
          body: { action, input },
        });

        if (error) {
          const status = (error as { context?: { status?: number } }).context
            ?.status;
          const isQuota =
            status === 402 || data?.error === "INSUFFICIENT_CREDITS";
          set({ isProcessing: false, lastError: error.message });
          return { ok: false, needsUpgrade: isQuota };
        }

        if (typeof data?.creditsRemaining === "number") {
          set({ creditsRemaining: data.creditsRemaining });
        }
        set({ isProcessing: false });
        return { ok: true, result: String(data?.result ?? "") };
      }

      // Offline / unconfigured fallback
      const allowed = get().consumeLocalCredit();
      set({ isProcessing: false });
      if (!allowed) {
        return { ok: false, needsUpgrade: true };
      }
      return {
        ok: true,
        result:
          action === "categorize_expense"
            ? "General"
            : "Local summary ready when connected to Supabase Edge Function.",
      };
    } catch {
      set({ isProcessing: false, lastError: "AI request failed." });
      return { ok: false };
    }
  },

  resetMonthlyCredits: () => set({ creditsRemaining: FREE_MONTHLY_CREDITS }),
}));
