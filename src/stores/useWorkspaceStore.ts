import { create } from "zustand";
import { db, initializeLocalDatabase } from "@/db/client";
import { workspaces, type WorkspaceRow } from "@/db/schema";
import { useThemeStore } from "@/stores/useThemeStore";
import { connectPowerSync } from "@/sync/powerSync";

export type SyncStatus = "offline" | "syncing" | "synced" | "error";

export interface CreateWorkspaceInput {
  name: string;
  hexColor: string;
  iconName?: string;
  isShared?: boolean;
  ownerId?: string;
}

export interface WorkspaceState {
  workspaces: WorkspaceRow[];
  activeWorkspaceId: string | null;
  isLoading: boolean;
  syncStatus: SyncStatus;

  loadWorkspaces: () => Promise<void>;
  selectWorkspace: (workspaceId: string) => void;
  createWorkspace: (input: CreateWorkspaceInput) => Promise<WorkspaceRow | null>;
  refreshSync: () => Promise<void>;
}

function syncThemeToWorkspace(workspace: WorkspaceRow | undefined) {
  if (workspace?.hexColor) {
    useThemeStore.getState().setAccentColor(workspace.hexColor);
  }
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  workspaces: [],
  activeWorkspaceId: null,
  isLoading: false,
  syncStatus: "offline",

  loadWorkspaces: async () => {
    set({ isLoading: true });
    try {
      await initializeLocalDatabase();
      const rows = await db.select().from(workspaces);
      const currentActiveId = get().activeWorkspaceId;
      const active =
        rows.find((w) => w.id === currentActiveId) ?? rows[0];

      set({
        workspaces: rows,
        activeWorkspaceId: active?.id ?? null,
        isLoading: false,
      });

      syncThemeToWorkspace(active);
    } catch {
      set({ isLoading: false, syncStatus: "error" });
    }
  },

  selectWorkspace: (workspaceId: string) => {
    const target = get().workspaces.find((w) => w.id === workspaceId);
    if (!target) {
      return;
    }

    set({ activeWorkspaceId: target.id });
    syncThemeToWorkspace(target);
  },

  createWorkspace: async (input: CreateWorkspaceInput) => {
    const trimmedName = input.name.trim();
    if (!trimmedName) {
      return null;
    }

    const now = new Date().toISOString();
    const newRow: WorkspaceRow = {
      id: `ws-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ownerId: input.ownerId ?? "local-owner",
      name: trimmedName,
      hexColor: input.hexColor.toUpperCase(),
      iconName: input.iconName ?? (input.isShared ? "people-outline" : "planet-outline"),
      isShared: Boolean(input.isShared),
      createdAt: now,
      updatedAt: now,
    };

    await db.insert(workspaces).values(newRow);

    set((state) => ({
      workspaces: [...state.workspaces, newRow],
      activeWorkspaceId: newRow.id,
    }));

    syncThemeToWorkspace(newRow);
    return newRow;
  },

  refreshSync: async () => {
    set({ syncStatus: "syncing" });
    try {
      const connected = await connectPowerSync();
      set({ syncStatus: connected ? "synced" : "offline" });
    } catch {
      set({ syncStatus: "error" });
    }
  },
}));
